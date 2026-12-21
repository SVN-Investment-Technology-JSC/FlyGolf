// Account roles per docs/api/conventions.md section 7 (FR-53).
// The web only does an early per-area block; the API enforces real permissions (NFR-01).

export const ROLES = ['golfer', 'partner', 'admin_manager', 'admin_operator'] as const;
export type Role = (typeof ROLES)[number];

export type Area = 'portal' | 'admin';

// Order is priority: `roleFor` shows the first role the user has.
const AREA_ROLES: Record<Area, readonly Role[]> = {
  // Admin does not enter the Portal: admin has its own course requests queue (FR-41). Approved 07/12.
  // A golfer enters the Portal only to claim a course (FR-30, T15); managing a course needs `partner` (`canManageCourses`).
  portal: ['partner', 'golfer'],
  // Per-action permissions for Admin / Operations are left to T21.
  admin: ['admin_manager', 'admin_operator'],
};

// First menu item. Points directly, not via `/portal` or `/admin`: the next.config redirect
// does not run when a Server Action navigates, so the URL would stay at `/portal` with no menu item highlighted.
export const AREA_HOME: Record<Area, string> = {
  portal: '/portal/requests',
  admin: '/admin/partners',
};

/** Where a golfer, or a partner without a course yet, claims a course and waits for verification (T15). */
export const CLAIM_HOME = '/portal/claim';

export function isRole(value: unknown): value is Role {
  return typeof value === 'string' && (ROLES as readonly string[]).includes(value);
}

export function canAccess(roles: readonly Role[], area: Area): boolean {
  return roles.some((role) => AREA_ROLES[area].includes(role));
}

/** Course management pages need the partner role; the API still checks the permission per course (BR-07). */
export function canManageCourses(roles: readonly Role[]): boolean {
  return roles.includes('partner');
}

/**
 * Default page by role. Admin takes precedence over partner; a golfer lands on the claim page.
 * A partner whose courses were all revoked is sent on to the claim page by the course pages.
 */
export function homeFor(roles: readonly Role[]): string | null {
  if (canAccess(roles, 'admin')) return AREA_HOME.admin;
  if (canManageCourses(roles)) return AREA_HOME.portal;
  if (canAccess(roles, 'portal')) return CLAIM_HOME;
  return null;
}

/** Role to show in an area's top bar. Role names are translated via `roles.<role>`. */
export function roleFor(roles: readonly Role[], area: Area): Role | null {
  return AREA_ROLES[area].find((r) => roles.includes(r)) ?? null;
}

/**
 * Accept only in-site paths to return to after sign-in, to prevent open redirects.
 * Valid: starts with a single `/`, not `//` or `/\`, and has no control characters.
 */
export function safeNext(value: string | null | undefined): string | null {
  if (typeof value !== 'string' || value.length === 0 || value.length > 512) return null;
  if (!value.startsWith('/')) return null;
  if (value.startsWith('//') || value.startsWith('/\\')) return null;
  // Control characters (tab, newline) and \ may be read by browsers as `//`.
  if (/[\u0000-\u001f\u007f\\]/.test(value)) return null;
  return value;
}
