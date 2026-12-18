'use client';

import type { ApiErrorBody } from '@/lib/api-error';

export type ApiResult<T> =
  | { ok: true; status: number; data: T }
  | { ok: false; status: number; error: ApiErrorBody | null };

type Method = 'GET' | 'POST' | 'PATCH' | 'PUT' | 'DELETE';

const readCookie = (name: string): string | undefined =>
  typeof document === 'undefined'
    ? undefined
    : document.cookie
        .split('; ')
        .find((c) => c.startsWith(`${name}=`))
        ?.slice(name.length + 1);

async function send(method: Method, path: string, body: unknown): Promise<Response | null> {
  const headers: Record<string, string> = {};
  if (body !== undefined) headers['content-type'] = 'application/json';
  // The web session is a cookie, so every write carries the CSRF token (decision 0003).
  if (method !== 'GET') headers['x-csrf-token'] = decodeURIComponent(readCookie('fg_csrf') ?? '');
  try {
    return await fetch(`/api/v1${path}`, {
      method,
      headers,
      body: body === undefined ? undefined : JSON.stringify(body),
      credentials: 'same-origin',
      cache: 'no-store',
    });
  } catch {
    return null;
  }
}

let refreshing: Promise<boolean> | null = null;

/** One shared refresh for parallel 401s: the access cookie lasts 30 minutes, the refresh cookie longer. */
function refreshSession(): Promise<boolean> {
  refreshing ??= send('POST', '/auth/refresh', undefined)
    .then((r) => !!r?.ok)
    .finally(() => {
      refreshing = null;
    });
  return refreshing;
}

/**
 * Calls the API from the browser with the session cookie. A 401 refreshes the session once and retries.
 * A lost network returns `status: 0` so forms can show the "cannot connect" message.
 */
export async function apiFetch<T = unknown>(
  path: string,
  { method = 'GET', body }: { method?: Method; body?: unknown } = {},
): Promise<ApiResult<T>> {
  let res = await send(method, path, body);
  if (res?.status === 401 && (await refreshSession())) res = await send(method, path, body);
  if (!res) return { ok: false, status: 0, error: null };
  const json = res.status === 204 ? null : await res.json().catch(() => null);
  if (res.ok) return { ok: true, status: res.status, data: json as T };
  return { ok: false, status: res.status, error: json as ApiErrorBody | null };
}
