import {
  BadgeCheck,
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

// Item names are translated at render via `nav.<area>.<key>`.
export type NavItem = { href: string; key: string; icon: LucideIcon };

// Menu follows wireframes S7 (Portal) and S8 (Admin). No payment item (BR-11).
export const NAV = {
  portal: [
    { href: '/portal/requests', key: 'requests', icon: Inbox },
    { href: '/portal/course', key: 'course', icon: Info },
    { href: '/portal/pricing', key: 'pricing', icon: SlidersHorizontal },
    { href: '/portal/status', key: 'status', icon: Wrench },
    { href: '/portal/claim', key: 'claim', icon: BadgeCheck },
  ],
  admin: [
    { href: '/admin/partners', key: 'partners', icon: ShieldCheck },
    { href: '/admin/courses', key: 'courses', icon: Map },
    { href: '/admin/course-requests', key: 'courseRequests', icon: ClipboardList },
    { href: '/admin/reports', key: 'reports', icon: Flag },
    { href: '/admin/audit-log', key: 'auditLog', icon: ScrollText },
  ],
} as const satisfies Record<Area, readonly NavItem[]>;

/** Portal items for someone without a permitted course: only the claim page (T15). */
export const PORTAL_CLAIM_ONLY = ['/portal/claim'] as const;

export function isActive(pathname: string, href: string): boolean {
  return pathname === href || pathname.startsWith(`${href}/`);
}
