import type { Me } from '@flygolf/api-client';

/**
 * - `loading`: đang đọc token và gọi `GET /me` lúc mở app (giữ splash).
 * - `signedOut`: chỉ mở nhóm `(auth)`.
 * - `onboarding`: golfer chưa có hồ sơ (`me.profile === null`), chỉ mở màn hồ sơ lần đầu.
 * - `signedIn`: mở 5 tab.
 */
export type SessionStatus = 'loading' | 'signedOut' | 'onboarding' | 'signedIn';

export function statusOf(me: Me | null): Exclude<SessionStatus, 'loading'> {
  if (!me) return 'signedOut';
  // Chỉ golfer phải điền hồ sơ lần đầu; tài khoản chỉ có vai trò đối tác hoặc admin thì không.
  if (me.roles.includes('golfer') && me.profile === null) return 'onboarding';
  return 'signedIn';
}
