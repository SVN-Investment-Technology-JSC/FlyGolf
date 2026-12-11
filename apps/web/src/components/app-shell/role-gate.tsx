import { redirect } from 'next/navigation';
import type { ReactNode } from 'react';

import { canAccess, type Area } from '@/lib/auth/roles';
import { getViewer } from '@/lib/auth/session';

/**
 * Second guard after `proxy.ts`: an invalid session goes to /login, a wrong role goes to
 * /forbidden. Wraps the page content so users with the wrong role receive nothing from the page.
 * Reads the session, so it must sit inside `<Suspense>`.
 *
 * Next dev treats a blocked page as abandoned and reports an instant navigation check error, so
 * pages in the area set `export const instant = false` (L1, Run v1).
 */
export async function RoleGate({ area, children }: { area: Area; children: ReactNode }) {
  const viewer = await getViewer();
  if (!viewer) redirect('/login');
  if (!canAccess(viewer.roles, area)) redirect('/forbidden');
  return children;
}
