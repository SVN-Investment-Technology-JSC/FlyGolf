import { cookies } from 'next/headers';
import { cache } from 'react';

import { isRole, type Role } from './roles';

// Reads the session on the server. Call only from a Server Component or Server Action.
//
// Real session (waiting on D06, SE1 T06): httpOnly cookie `SESSION_COOKIE` set by the API (decision 0002-S2),
// the web calls `GET /me` with the cookie to get `{ id, displayName, roles }`. 401 means not signed in.
// Cookie name and endpoint await SE1 confirmation; once settled, change only this file and `src/proxy.ts`.
//
// Before D06, dev uses the `DEV_ROLE_COOKIE` cookie set by the /login page.
// Production ignores this cookie entirely.

export const SESSION_COOKIE = 'fg_session';
export const DEV_ROLE_COOKIE = 'fg_dev_role';

export type Viewer = {
  id: string;
  displayName: string;
  roles: Role[];
};

export const API_BASE_URL = process.env.API_BASE_URL ?? 'http://localhost:3333';

export const devAuthEnabled = process.env.NODE_ENV !== 'production';

const DEV_VIEWERS: Record<Role, Viewer> = {
  golfer: { id: 'dev-golfer', displayName: 'Trần Ngọc Hưng', roles: ['golfer'] },
  partner: { id: 'dev-partner', displayName: 'Nguyễn Lan', roles: ['golfer', 'partner'] },
  admin_manager: { id: 'dev-admin-manager', displayName: 'Phạm Quang Minh', roles: ['admin_manager'] },
  admin_operator: { id: 'dev-admin-operator', displayName: 'Nguyễn Hà', roles: ['admin_operator'] },
};

/** The signed-in user, or `null`. Multiple calls in one request read only once. */
export const getViewer = cache(async (): Promise<Viewer | null> => {
  const jar = await cookies();

  // Real session: call GET /me with the cookie. 401 or a network error means not signed in.
  const session = jar.get(SESSION_COOKIE)?.value;
  if (session) {
    try {
      const res = await fetch(`${API_BASE_URL}/api/v1/me`, {
        headers: { cookie: `${SESSION_COOKIE}=${session}` },
        cache: 'no-store',
      });
      if (res.ok) {
        const me = (await res.json()) as { id: string; displayName: string; roles: Role[] };
        return { id: me.id, displayName: me.displayName, roles: me.roles.filter(isRole) };
      }
    } catch {
      // API did not respond: treat as no session
    }
  }

  if (devAuthEnabled) {
    const role = jar.get(DEV_ROLE_COOKIE)?.value;
    if (isRole(role)) return DEV_VIEWERS[role];
  }

  return null;
});
