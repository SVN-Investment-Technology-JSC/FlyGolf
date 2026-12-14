import '../api/generated/fly_golf_api.dart';

/// - `loading`: reading the token and calling `GET /me` at app start (keeps the splash screen).
/// - `signedOut`: only the sign-in group is open.
/// - `onboarding`: golfer without a profile (`me.profile == null`), only the first-time profile screen is open.
/// - `signedIn`: the 5 tabs are open.
enum SessionStatus { loading, signedOut, onboarding, signedIn }

bool isGolfer(Me me) => me.roles.any((r) => r.toJson() == 'golfer');

SessionStatus statusOf(Me? me) {
  if (me == null) return SessionStatus.signedOut;
  // Only golfers must fill in the first-time profile; accounts with only the partner or admin role do not.
  if (isGolfer(me) && me.profile == null) return SessionStatus.onboarding;
  return SessionStatus.signedIn;
}
