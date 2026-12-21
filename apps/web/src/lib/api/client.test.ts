import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { apiFetch } from './client';

type Call = { url: string; init: RequestInit };
let calls: Call[];

function mockFetch(...responses: (Response | Error)[]) {
  calls = [];
  vi.stubGlobal(
    'fetch',
    vi.fn(async (url: string, init: RequestInit) => {
      calls.push({ url, init });
      const next = responses.shift();
      if (next instanceof Error) throw next;
      return next ?? new Response(null, { status: 500 });
    }),
  );
}

const json = (status: number, body: unknown) =>
  new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } });

beforeEach(() => {
  vi.stubGlobal('document', { cookie: 'fg_session_exp=1; fg_csrf=tok%3D1' });
});
afterEach(() => vi.unstubAllGlobals());

describe('apiFetch', () => {
  it('gửi CSRF cho thao tác ghi, không gửi cho GET', async () => {
    mockFetch(json(200, { items: [] }), json(200, { ok: true }));
    await apiFetch('/partner/courses');
    await apiFetch('/partner-claims', { method: 'POST', body: { courseId: 'x' } });
    const h0 = calls[0].init.headers as Record<string, string>;
    const h1 = calls[1].init.headers as Record<string, string>;
    expect(calls[0].url).toBe('/api/v1/partner/courses');
    expect(h0['x-csrf-token']).toBeUndefined();
    expect(h1['x-csrf-token']).toBe('tok=1');
    expect(h1['content-type']).toBe('application/json');
    expect(calls[1].init.body).toBe('{"courseId":"x"}');
  });

  it('401 thì làm mới phiên một lần rồi thử lại', async () => {
    mockFetch(json(401, { code: 'UNAUTHENTICATED' }), new Response(null, { status: 204 }), json(200, { id: 1 }));
    const r = await apiFetch('/partner/courses');
    expect(calls.map((c) => c.url)).toEqual(['/api/v1/partner/courses', '/api/v1/auth/refresh', '/api/v1/partner/courses']);
    expect(r).toEqual({ ok: true, status: 200, data: { id: 1 } });
  });

  it('làm mới thất bại thì trả 401, không lặp', async () => {
    mockFetch(json(401, { code: 'UNAUTHENTICATED' }), json(401, { code: 'UNAUTHENTICATED' }));
    const r = await apiFetch('/partner/courses');
    expect(calls).toHaveLength(2);
    expect(r).toEqual({ ok: false, status: 401, error: { code: 'UNAUTHENTICATED' } });
  });

  it('mất mạng trả status 0', async () => {
    mockFetch(new TypeError('Failed to fetch'));
    expect(await apiFetch('/partner/courses')).toEqual({ ok: false, status: 0, error: null });
  });

  it('204 trả data null', async () => {
    mockFetch(new Response(null, { status: 204 }));
    expect(await apiFetch('/x', { method: 'DELETE' })).toEqual({ ok: true, status: 204, data: null });
  });
});
