import type { AuthSession, AuthTokens } from '@flygolf/api-client';

import { ApiError, toApiError } from './errors';

/** Token đã lưu. `accessExpiresAt` (epoch ms) để biết token sắp hết hạn; chưa dùng để làm mới trước. */
export type StoredTokens = { accessToken: string; refreshToken: string; accessExpiresAt: number };

export interface TokenStore {
  get(): Promise<StoredTokens | null>;
  set(tokens: StoredTokens): Promise<void>;
  clear(): Promise<void>;
}

export type RequestOptions = {
  method?: 'GET' | 'POST' | 'PATCH' | 'PUT' | 'DELETE';
  /** Body JSON. */
  body?: unknown;
  /** Body `multipart/form-data` (tải ảnh). Không đặt `content-type` để fetch tự thêm boundary. */
  form?: FormData;
  query?: Record<string, string | number | boolean | undefined>;
  /** `false`: không gửi Bearer, không làm mới khi 401 (các endpoint đăng nhập). */
  auth?: boolean;
};

export type FetchFn = (url: string, init?: RequestInit) => Promise<Response>;

type Deps = {
  baseUrl: string;
  store: TokenStore;
  fetchImpl?: FetchFn;
  now?: () => number;
  /** Gọi khi refresh thất bại và token đã bị xoá: phiên đã hết, về màn đăng nhập. */
  onSessionExpired?: () => void;
  /** Quá thời gian này mà chưa có phản hồi thì huỷ và coi như lỗi mạng (mặc định 15 giây). */
  timeoutMs?: number;
};

export const REQUEST_TIMEOUT_MS = 15_000;

export function toStoredTokens(tokens: AuthTokens, now: number): StoredTokens {
  return {
    accessToken: tokens.accessToken,
    refreshToken: tokens.refreshToken,
    accessExpiresAt: now + tokens.expiresInSeconds * 1000,
  };
}

export type ApiClient = ReturnType<typeof createApiClient>;

/**
 * Client gọi API cho mobile (conventions mục 7): `Authorization: Bearer`, gặp 401 thì gọi
 * `POST /auth/refresh { refreshToken }` rồi gọi lại.
 *
 * Refresh token xoay vòng và chỉ dùng được một lần: hai request cùng làm mới sẽ khiến lần sau nhận 401
 * và đăng xuất nhầm. Vì vậy mọi request gặp 401 cùng lúc chờ chung một lần làm mới.
 */
export function createApiClient({
  baseUrl,
  store,
  fetchImpl = fetch,
  now = Date.now,
  onSessionExpired,
  timeoutMs = REQUEST_TIMEOUT_MS,
}: Deps) {
  let refreshing: Promise<StoredTokens | null> | null = null;

  async function send(path: string, opts: RequestOptions, accessToken: string | null): Promise<Response> {
    // Tự ghép query: URLSearchParams của React Native không đủ hàm.
    const query = Object.entries(opts.query ?? {})
      .filter(([, v]) => v !== undefined)
      .map(([k, v]) => `${encodeURIComponent(k)}=${encodeURIComponent(String(v))}`)
      .join('&');
    const url = baseUrl.replace(/\/$/, '') + path + (query ? `?${query}` : '');
    const headers: Record<string, string> = { accept: 'application/json' };
    if (accessToken) headers.authorization = `Bearer ${accessToken}`;
    let body: BodyInit | undefined;
    if (opts.form) body = opts.form;
    else if (opts.body !== undefined) {
      headers['content-type'] = 'application/json';
      body = JSON.stringify(opts.body);
    }
    // Mạng treo không trả lỗi thì nút không được kẹt mãi ở trạng thái đang gửi.
    // Gửi file (ảnh tới 2 MB) được chờ lâu hơn.
    const limit = opts.form ? timeoutMs * 4 : timeoutMs;
    const controller = new AbortController();
    let timer: ReturnType<typeof setTimeout> | undefined;
    const timeout = new Promise<never>((_, reject) => {
      timer = setTimeout(() => {
        controller.abort();
        reject(new Error('timeout'));
      }, limit);
    });
    try {
      return await Promise.race([
        fetchImpl(url, { method: opts.method ?? 'GET', headers, body, signal: controller.signal }),
        timeout,
      ]);
    } catch {
      throw new ApiError(0, 'NETWORK', '');
    } finally {
      clearTimeout(timer);
    }
  }

  async function parse<T>(res: Response): Promise<T> {
    if (res.status === 204) return undefined as T;
    const text = await res.text();
    let json: unknown = null;
    if (text) {
      try {
        json = JSON.parse(text);
      } catch {
        json = null;
      }
    }
    if (!res.ok) throw toApiError(res.status, json);
    return json as T;
  }

  /** Làm mới một lần dùng chung. Trả `null` khi phiên đã hết (token đã bị xoá). */
  function refreshOnce(): Promise<StoredTokens | null> {
    refreshing ??= (async () => {
      try {
        const current = await store.get();
        if (!current) return null;
        const res = await send('/auth/refresh', { method: 'POST', body: { refreshToken: current.refreshToken } }, null);
        if (res.status === 401 || res.status === 403) {
          await store.clear();
          onSessionExpired?.();
          return null;
        }
        const session = await parse<AuthSession>(res);
        if (!session.tokens) throw new ApiError(res.status, 'INTERNAL_ERROR', '');
        const next = toStoredTokens(session.tokens, now());
        await store.set(next);
        return next;
      } finally {
        refreshing = null;
      }
    })();
    return refreshing;
  }

  async function request<T>(path: string, opts: RequestOptions = {}): Promise<T> {
    if (opts.auth === false) return parse<T>(await send(path, opts, null));

    const tokens = await store.get();
    const res = await send(path, opts, tokens?.accessToken ?? null);
    if (res.status !== 401 || !tokens) return parse<T>(res);

    // Request khác đã làm mới trong lúc request này chờ: dùng token mới, không làm mới lần nữa.
    const latest = await store.get();
    const fresh = latest && latest.accessToken !== tokens.accessToken ? latest : await refreshOnce();
    if (!fresh) throw new ApiError(401, 'UNAUTHENTICATED', '');
    return parse<T>(await send(path, opts, fresh.accessToken));
  }

  return { request };
}
