// Vai trò tài khoản theo docs/api/conventions.md mục 7 (FR-53).
// Web chỉ chặn sớm theo khu vực; quyền thật do API kiểm (NFR-01).

export const ROLES = ['golfer', 'partner', 'admin_manager', 'admin_operator'] as const;
export type Role = (typeof ROLES)[number];

export type Area = 'portal' | 'admin';

const AREA_ROLES: Record<Area, readonly Role[]> = {
  // Admin không vào Portal: admin có hàng "Yêu cầu sân" riêng (FR-41). Đã duyệt 07/12.
  portal: ['partner'],
  // Phân quyền Quản trị / Vận hành theo từng thao tác để T21.
  admin: ['admin_manager', 'admin_operator'],
};

// Mục đầu của menu. Trỏ thẳng, không qua `/portal` hay `/admin`: redirect trong next.config
// không chạy khi Server Action chuyển trang, URL sẽ dừng ở `/portal` và menu không tô mục nào.
export const AREA_HOME: Record<Area, string> = {
  portal: '/portal/requests',
  admin: '/admin/partners',
};

export const ROLE_LABEL: Record<Role, string> = {
  golfer: 'Golfer',
  partner: 'Đối tác sân',
  admin_manager: 'Quản trị',
  admin_operator: 'Vận hành',
};

export function isRole(value: unknown): value is Role {
  return typeof value === 'string' && (ROLES as readonly string[]).includes(value);
}

export function canAccess(roles: readonly Role[], area: Area): boolean {
  return roles.some((role) => AREA_ROLES[area].includes(role));
}

/** Trang mặc định theo vai trò. Admin ưu tiên hơn đối tác; golfer không có trang web. */
export function homeFor(roles: readonly Role[]): string | null {
  if (canAccess(roles, 'admin')) return AREA_HOME.admin;
  if (canAccess(roles, 'portal')) return AREA_HOME.portal;
  return null;
}

/** Vai trò để hiện trên thanh trên của một khu vực. */
export function roleLabelFor(roles: readonly Role[], area: Area): string | null {
  const role = roles.find((r) => AREA_ROLES[area].includes(r));
  return role ? ROLE_LABEL[role] : null;
}

/**
 * Chỉ nhận đường dẫn trong site để quay lại sau đăng nhập, chống open redirect.
 * Hợp lệ: bắt đầu bằng một dấu `/`, không phải `//` hay `/\`, không chứa ký tự điều khiển.
 */
export function safeNext(value: string | null | undefined): string | null {
  if (typeof value !== 'string' || value.length === 0 || value.length > 512) return null;
  if (!value.startsWith('/')) return null;
  if (value.startsWith('//') || value.startsWith('/\\')) return null;
  // Ký tự điều khiển (tab, xuống dòng) và dấu \ có thể bị trình duyệt hiểu thành `//`.
  if (/[\u0000-\u001f\u007f\\]/.test(value)) return null;
  return value;
}
