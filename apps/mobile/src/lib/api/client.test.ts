import { describe, expect, it, vi } from 'vitest';

import { createApiClient, type FetchFn, type StoredTokens, type TokenStore } from './client';
import { ApiError } from './errors';

const BASE = 'http://api.test/api/v1';

function memoryStore(initial: StoredTokens | null): TokenStore & { value: StoredTokens | null } {
  const s = {
    value: initial,
    async get() {
      return s.value;
    },
    async set(t: StoredTokens) {
      s.value = t;
    },
    async clear() {
      s.value = null;
    },
  };
  return s;
}

const json = (status: number, body: unknown) =>
  new Response(body === undefined ? null : JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } });

const tokens = (n: number): StoredTokens => ({ accessToken: `a${n}`, refreshToken: `r${n}`, accessExpiresAt: 0 });

const refreshed = {
  user: { id: 'u1', displayName: 'An', avatarUrl: null, roles: ['golfer'] },
  tokens: { accessToken: 'a2', refreshToken: 'r2', expiresInSeconds: 1800 },
};

describe('createApiClient', () => {
  it('gửi Bearer, query và body JSON', async () => {
    const fetchImpl = vi.fn<FetchFn>(async () => json(200, { ok: true }));
    const client = createApiClient({ baseUrl: BASE, store: memoryStore(tokens(1)), fetchImpl });
    await client.request('/areas', { query: { all: 'true', skip: undefined } });
    await client.request('/me/profile', { method: 'PATCH', body: { handicap: 18.5 } });

    expect(fetchImpl.mock.calls[0][0]).toBe(`${BASE}/areas?all=true`);
    expect(fetchImpl.mock.calls[0][1]).toMatchObject({ method: 'GET', headers: { authorization: 'Bearer a1' } });
    expect(fetchImpl.mock.calls[1][1]).toMatchObject({
      method: 'PATCH',
      headers: { 'content-type': 'application/json' },
      body: '{"handicap":18.5}',
    });
  });

  it('endpoint đăng nhập không gửi Bearer', async () => {
    const fetchImpl = vi.fn<FetchFn>(async () => json(200, { expiresInSeconds: 300, resendAfterSeconds: 60 }));
    const client = createApiClient({ baseUrl: BASE, store: memoryStore(tokens(1)), fetchImpl });
    await client.request('/auth/otp/request', { method: 'POST', body: { phone: '0900000001' }, auth: false });
    expect(fetchImpl.mock.calls[0][1]?.headers).not.toHaveProperty('authorization');
  });

  it('BE-04: ba request cùng gặp 401 chỉ làm mới một lần rồi gọi lại', async () => {
    const store = memoryStore(tokens(1));
    let refreshCalls = 0;
    const fetchImpl = vi.fn<FetchFn>(async (url, init) => {
      if (url.endsWith('/auth/refresh')) {
        refreshCalls += 1;
        expect(JSON.parse(String(init?.body))).toEqual({ refreshToken: 'r1' });
        await new Promise((r) => setTimeout(r, 10));
        return json(200, refreshed);
      }
      const auth = (init?.headers as Record<string, string>).authorization;
      return auth === 'Bearer a2' ? json(200, { url }) : json(401, { code: 'UNAUTHENTICATED', message: '', details: null });
    });
    const client = createApiClient({ baseUrl: BASE, store, fetchImpl, now: () => 1000 });

    const results = await Promise.all([client.request('/me'), client.request('/areas'), client.request('/courses')]);

    expect(refreshCalls).toBe(1);
    expect(results).toHaveLength(3);
    expect(store.value).toEqual({ accessToken: 'a2', refreshToken: 'r2', accessExpiresAt: 1000 + 1800 * 1000 });
  });

  it('BE-05: làm mới bị 401 thì xoá token, báo hết phiên', async () => {
    const store = memoryStore(tokens(1));
    const onSessionExpired = vi.fn();
    const fetchImpl = vi.fn<FetchFn>(async () => json(401, { code: 'UNAUTHENTICATED', message: '', details: null }));
    const client = createApiClient({ baseUrl: BASE, store, fetchImpl, onSessionExpired });

    await expect(client.request('/me')).rejects.toMatchObject({ code: 'UNAUTHENTICATED', status: 401 });
    expect(store.value).toBeNull();
    expect(onSessionExpired).toHaveBeenCalledTimes(1);
  });

  it('mất mạng lúc làm mới thì giữ token', async () => {
    const store = memoryStore(tokens(1));
    const fetchImpl = vi.fn<FetchFn>(async (url) => {
      if (url.endsWith('/auth/refresh')) throw new TypeError('Network request failed');
      return json(401, { code: 'UNAUTHENTICATED', message: '', details: null });
    });
    const client = createApiClient({ baseUrl: BASE, store, fetchImpl });

    await expect(client.request('/me')).rejects.toMatchObject({ code: 'NETWORK' });
    expect(store.value).toEqual(tokens(1));
  });

  it('chưa có token thì không làm mới, trả lỗi 401', async () => {
    const fetchImpl = vi.fn<FetchFn>(async () => json(401, { code: 'UNAUTHENTICATED', message: '', details: null }));
    const client = createApiClient({ baseUrl: BASE, store: memoryStore(null), fetchImpl });
    await expect(client.request('/me')).rejects.toBeInstanceOf(ApiError);
    expect(fetchImpl).toHaveBeenCalledTimes(1);
  });

  it('lỗi mạng trả ApiError NETWORK; body không phải JSON vẫn ra lỗi theo mã HTTP', async () => {
    const offline = createApiClient({
      baseUrl: BASE,
      store: memoryStore(null),
      fetchImpl: vi.fn<FetchFn>(async () => {
        throw new TypeError('Network request failed');
      }),
    });
    await expect(offline.request('/areas')).rejects.toMatchObject({ code: 'NETWORK', status: 0 });

    const gateway = createApiClient({
      baseUrl: BASE,
      store: memoryStore(null),
      fetchImpl: vi.fn<FetchFn>(async () => new Response('<html>503</html>', { status: 503 })),
    });
    await expect(gateway.request('/areas')).rejects.toMatchObject({ code: 'INTERNAL_ERROR', status: 503 });
  });

  it('204 trả undefined', async () => {
    const client = createApiClient({ baseUrl: BASE, store: memoryStore(tokens(1)), fetchImpl: vi.fn<FetchFn>(async () => json(204, undefined)) });
    await expect(client.request('/auth/logout', { method: 'POST' })).resolves.toBeUndefined();
  });

  it('quá thời gian chờ thì huỷ request và báo lỗi mạng', async () => {
    vi.useFakeTimers();
    try {
      let signal: AbortSignal | undefined;
      const fetchImpl = vi.fn<FetchFn>((_url, init) => {
        signal = init?.signal ?? undefined;
        return new Promise<Response>(() => {});
      });
      const client = createApiClient({ baseUrl: BASE, store: memoryStore(null), fetchImpl, timeoutMs: 1000 });
      const pending = client.request('/auth/otp/request', { method: 'POST', body: { phone: '+84900000001' }, auth: false });
      const assertion = expect(pending).rejects.toMatchObject({ status: 0, code: 'NETWORK' });
      await vi.advanceTimersByTimeAsync(1000);
      await assertion;
      expect(signal?.aborted).toBe(true);
    } finally {
      vi.useRealTimers();
    }
  });
});
