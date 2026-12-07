import { cookies } from 'next/headers';
import { cache } from 'react';

import { isRole, type Role } from './roles';

// Đọc phiên ở server. Chỉ gọi từ Server Component hoặc Server Action.
//
// Phiên thật (chờ D06, SE1 T06): cookie httpOnly `SESSION_COOKIE` do API đặt (quyết định 0002-S2),
// web gọi `GET /me` kèm cookie để lấy `{ id, displayName, roles }`. 401 thì coi như chưa đăng nhập.
// Tên cookie và endpoint đang chờ SE1 xác nhận; khi chốt chỉ sửa file này và `src/proxy.ts`.
//
// Trước khi có D06, bản dev dùng cookie `DEV_ROLE_COOKIE` do trang /login đặt.
// Bản production bỏ qua cookie này hoàn toàn.

export const SESSION_COOKIE = 'fg_session';
export const DEV_ROLE_COOKIE = 'fg_dev_role';

export type Viewer = {
  id: string;
  displayName: string;
  roles: Role[];
};

export const devAuthEnabled = process.env.NODE_ENV !== 'production';

const DEV_VIEWERS: Record<Role, Viewer> = {
  golfer: { id: 'dev-golfer', displayName: 'Trần Ngọc Hưng', roles: ['golfer'] },
  partner: { id: 'dev-partner', displayName: 'Nguyễn Lan', roles: ['golfer', 'partner'] },
  admin_manager: { id: 'dev-admin-manager', displayName: 'Phạm Quang Minh', roles: ['admin_manager'] },
  admin_operator: { id: 'dev-admin-operator', displayName: 'Nguyễn Hà', roles: ['admin_operator'] },
};

/** Người đang đăng nhập, hoặc `null`. Gọi nhiều lần trong một request chỉ đọc một lần. */
export const getViewer = cache(async (): Promise<Viewer | null> => {
  const jar = await cookies();

  if (devAuthEnabled) {
    const role = jar.get(DEV_ROLE_COOKIE)?.value;
    if (isRole(role)) return DEV_VIEWERS[role];
  }

  // Chưa có API đăng nhập (D06): chưa có phiên thật.
  return null;
});
