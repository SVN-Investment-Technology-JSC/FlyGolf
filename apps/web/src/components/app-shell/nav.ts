import {
  ClipboardList,
  Flag,
  Inbox,
  Info,
  Map,
  ScrollText,
  ShieldCheck,
  SlidersHorizontal,
  Wrench,
  type LucideIcon,
} from 'lucide-react';

import type { Area } from '@/lib/auth/roles';

export type NavItem = { href: string; label: string; icon: LucideIcon };

// Menu theo wireframe S7 (Portal) và S8 (Admin). Không có mục thanh toán (BR-11).
export const NAV: Record<Area, NavItem[]> = {
  portal: [
    { href: '/portal/requests', label: 'Yêu cầu sân', icon: Inbox },
    { href: '/portal/course', label: 'Thông tin sân', icon: Info },
    { href: '/portal/pricing', label: 'Giá và cấu hình', icon: SlidersHorizontal },
    { href: '/portal/status', label: 'Tình trạng, bảo trì', icon: Wrench },
  ],
  admin: [
    { href: '/admin/partners', label: 'Xác minh đối tác', icon: ShieldCheck },
    { href: '/admin/courses', label: 'Danh mục sân', icon: Map },
    { href: '/admin/course-requests', label: 'Yêu cầu sân', icon: ClipboardList },
    { href: '/admin/reports', label: 'Báo cáo, chặn', icon: Flag },
    { href: '/admin/audit-log', label: 'Audit log', icon: ScrollText },
  ],
};

export const AREA_TITLE: Record<Area, string> = {
  portal: 'Đối tác',
  admin: 'Admin',
};

export function isActive(pathname: string, href: string): boolean {
  return pathname === href || pathname.startsWith(`${href}/`);
}
