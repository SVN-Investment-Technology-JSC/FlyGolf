'use server';

import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';

import { homeFor, isRole, safeNext } from './roles';
import { API_BASE_URL, DEV_ROLE_COOKIE, SESSION_COOKIE, devAuthEnabled } from './session';

/** Dev only: sign in as a role to test permissions before the sign-in API exists. */
export async function signInAsDev(formData: FormData): Promise<void> {
  if (!devAuthEnabled) {
    throw new Error('Dev sign-in is not available in production.');
  }
  const role = formData.get('role');
  if (!isRole(role)) {
    throw new Error('Invalid role.');
  }

  const jar = await cookies();
  jar.set(DEV_ROLE_COOKIE, role, { httpOnly: true, sameSite: 'lax', path: '/' });

  const next = safeNext(formData.get('next')?.toString());
  redirect(next ?? homeFor([role]) ?? '/');
}

export async function signOut(): Promise<void> {
  const jar = await cookies();
  jar.delete(DEV_ROLE_COOKIE);

  // Revoke the session at the API (idempotent, 204). The web must send X-CSRF-Token with the fg_csrf cookie value.
  const cookie = ['fg_session', 'fg_refresh', 'fg_csrf', 'fg_session_exp']
    .flatMap((n) => (jar.get(n) ? [`${n}=${jar.get(n)!.value}`] : []))
    .join('; ');
  if (cookie) {
    try {
      await fetch(`${API_BASE_URL}/api/v1/auth/logout`, {
        method: 'POST',
        headers: { cookie, 'x-csrf-token': jar.get('fg_csrf')?.value ?? '' },
        cache: 'no-store',
      });
    } catch {
      // API did not respond: still clear the web-side cookies
    }
  }
  // A Server Action does not pass the API's Set-Cookie to the browser, so clear the four cookies here.
  jar.delete(SESSION_COOKIE);
  jar.delete('fg_csrf');
  jar.delete('fg_session_exp');
  jar.delete({ name: 'fg_refresh', path: '/api/v1/auth' });
  redirect('/login');
}

