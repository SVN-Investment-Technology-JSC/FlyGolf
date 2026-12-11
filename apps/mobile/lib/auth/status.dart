import '../api/generated/fly_golf_api.dart';

/// - `loading`: đang đọc token và gọi `GET /me` lúc mở app (giữ màn chờ).
/// - `signedOut`: chỉ mở nhóm đăng nhập.
/// - `onboarding`: golfer chưa có hồ sơ (`me.profile == null`), chỉ mở màn hồ sơ lần đầu.
/// - `signedIn`: mở 5 tab.
enum SessionStatus { loading, signedOut, onboarding, signedIn }

bool isGolfer(Me me) => me.roles.any((r) => r.toJson() == 'golfer');

SessionStatus statusOf(Me? me) {
  if (me == null) return SessionStatus.signedOut;
  // Chỉ golfer phải điền hồ sơ lần đầu; tài khoản chỉ có vai trò đối tác hoặc admin thì không.
  if (isGolfer(me) && me.profile == null) return SessionStatus.onboarding;
  return SessionStatus.signedIn;
}
