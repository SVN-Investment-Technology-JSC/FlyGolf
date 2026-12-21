import type { ReactNode } from 'react';

import { requireCourse } from '@/lib/portal/courses';

// Course management pages: only a partner with at least one permitted course gets here; others go to the claim page.
// Reads the session, so blocking pages opt out of instant navigation (L1, see RoleGate).
export const instant = false;

export default async function ManageLayout({ children }: { children: ReactNode }) {
  await requireCourse();
  return children;
}
