import { redirect } from 'next/navigation';
import type { ReactNode } from 'react';

import { canAccess, type Area } from '@/lib/auth/roles';
import { getViewer } from '@/lib/auth/session';

/**
 * Lớp chặn thứ hai sau `proxy.ts`: phiên không hợp lệ thì về /login, sai vai trò thì sang
 * /forbidden. Bọc nội dung trang để người sai vai trò không nhận được gì của trang.
 * Đọc phiên nên phải nằm trong `<Suspense>`.
 *
 * Next bản dev coi trang bị chặn là trang bị bỏ và báo lỗi kiểm tra điều hướng tức thì, nên các
 * trang trong khu vực đặt `export const instant = false` (L1, Run v1).
 */
export async function RoleGate({ area, children }: { area: Area; children: ReactNode }) {
  const viewer = await getViewer();
  if (!viewer) redirect('/login');
  if (!canAccess(viewer.roles, area)) redirect('/forbidden');
  return children;
}
