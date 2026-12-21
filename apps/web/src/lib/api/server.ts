import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';

import { API_BASE_URL, SESSION_COOKIE } from '@/lib/auth/session';

const SESSION_EXP_COOKIE = 'fg_session_exp';

export class ApiReadError extends Error {
  constructor(
    readonly status: number,
    readonly code: string | undefined,
  ) {
    super(`API ${status}${code ? ` ${code}` : ''}`);
  }
}

/**
 * Reads API data in a Server Component with the session cookie. Must run inside `<Suspense>`.
 * 401 sends the user to /login, which refreshes the session silently and comes back to `next`.
 * Without any API session (dev role cookie only) it throws, so the page shows its error state.
 * Other errors throw `ApiReadError`; 404 is returned as `null` so pages can show their own empty state.
 */
export async function apiGet<T>(path: string, next: string): Promise<T | null> {
  const jar = await cookies();
  const session = jar.get(SESSION_COOKIE)?.value;
  if (!session) {
    // Access cookie expired but the session can still be refreshed: /login refreshes it and comes back.
    if (jar.has(SESSION_EXP_COOKIE)) redirect(`/login?next=${encodeURIComponent(next)}`);
    // No API session at all (for example a dev role cookie): fail instead of looping through /login.
    throw new ApiReadError(401, 'UNAUTHENTICATED');
  }
  let res: Response;
  try {
    res = await fetch(`${API_BASE_URL}/api/v1${path}`, {
      headers: { cookie: `${SESSION_COOKIE}=${session}` },
      cache: 'no-store',
    });
  } catch {
    throw new ApiReadError(0, 'NETWORK');
  }
  if (res.status === 401) redirect(`/login?next=${encodeURIComponent(next)}`);
  if (res.status === 404) return null;
  if (!res.ok) {
    const body = (await res.json().catch(() => null)) as { code?: string } | null;
    throw new ApiReadError(res.status, body?.code);
  }
  return (await res.json()) as T;
}
