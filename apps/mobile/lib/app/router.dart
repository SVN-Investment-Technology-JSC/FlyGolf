import 'package:flutter/foundation.dart';
import 'package:material_ui/material_ui.dart' show MaterialPage;
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';

import '../auth/session.dart';
import '../auth/status.dart';
import '../courses/course_detail_screen.dart';
import '../courses/explore_screen.dart';
import '../flights/attendance_screen.dart';
import '../flights/create_flight_screen.dart';
import '../flights/flight_detail_screen.dart';
import '../flights/flights_screen.dart';
import '../moderation/blocked_users_screen.dart';
import '../notifications/notifications_screen.dart';
import '../util/legal.dart';
import 'screens/auth/legal.dart';
import 'screens/auth/login.dart';
import 'screens/auth/otp.dart';
import 'screens/auth/register.dart';
import 'screens/boot.dart';
import 'screens/setup_profile.dart';
import 'screens/tabs/placeholders.dart';
import 'screens/tabs/profile.dart';
import 'screens/tabs/tab_shell.dart';
import 'screens/ui_kit.dart';

abstract final class Routes {
  static const boot = '/boot';
  static const login = '/login';
  static const otp = '/login/otp';
  static const register = '/login/otp/register';
  static const setupProfile = '/setup-profile';
  static const explore = '/explore';
  static String course(String id) => '/explore/courses/$id';
  static String createFlightAt(String courseId) =>
      '/explore/courses/$courseId/create-flight';
  static const flights = '/flights';
  static const createFlight = '/flights/create';
  static String flight(String id) => '/flights/$id';
  static String flightAtCourse(String courseId, String id) =>
      '/explore/courses/$courseId/flights/$id';
  static const trips = '/trips';
  static String tripFlight(String id) => '/trips/flights/$id';
  static const notifications = '/notifications';
  static String notificationFlight(String id) => '/notifications/flights/$id';
  static const profile = '/profile';
  static const blockedUsers = '/profile/blocked';
  static const uiKit = '/ui-kit';

  static String legal(LegalDoc doc) => '/legal/${doc.name}';
}

/// Flight details with its edit and attendance screens, mounted under each tab that opens Flights.
GoRoute _flightRoute(String path) => GoRoute(
  path: path,
  builder: (_, s) => FlightDetailScreen(
    flightId: s.pathParameters['flightId']!,
    courseId: s.pathParameters['courseId'],
  ),
  routes: [
    GoRoute(
      path: 'edit',
      builder: (_, s) =>
          CreateFlightScreen(flightId: s.pathParameters['flightId']!),
    ),
    GoRoute(
      path: 'attendance',
      builder: (_, s) =>
          AttendanceScreen(flightId: s.pathParameters['flightId']!),
    ),
  ],
);

bool _isAuthPath(String loc) =>
    loc.startsWith(Routes.login) || loc.startsWith('/legal/');

/// Guards screens by session: only one group of screens is open at a time. When the session changes, go_router reruns `redirect`
/// and replaces the whole screen stack, so the Back button cannot return to the sign-in screen.
/// This is only a UI guard; the API enforces real permissions (NFR-01).
String? redirectFor(SessionState s, String loc) {
  if (s.loading || s.bootError != null) {
    return loc == Routes.boot ? null : Routes.boot;
  }
  return switch (s.status) {
    SessionStatus.loading => Routes.boot,
    SessionStatus.signedOut => _isAuthPath(loc) ? null : Routes.login,
    SessionStatus.onboarding =>
      loc == Routes.setupProfile ? null : Routes.setupProfile,
    SessionStatus.signedIn =>
      loc == Routes.boot || loc == Routes.setupProfile || _isAuthPath(loc)
          ? Routes.explore
          : null,
  };
}

final routerProvider = Provider<GoRouter>((ref) {
  final session = ValueNotifier<SessionState>(ref.read(sessionProvider));
  ref.listen(sessionProvider, (_, next) => session.value = next);
  ref.onDispose(session.dispose);

  final router = GoRouter(
    initialLocation: Routes.boot,
    refreshListenable: session,
    redirect: (_, state) => redirectFor(session.value, state.matchedLocation),
    routes: [
      GoRoute(path: Routes.boot, builder: (_, _) => const BootScreen()),
      GoRoute(
        path: Routes.login,
        builder: (_, _) => const LoginScreen(),
        routes: [
          GoRoute(
            path: 'otp',
            builder: (_, state) => OtpScreen(
              phone: state.uri.queryParameters['phone'] ?? '',
              resendAfter:
                  int.tryParse(
                    state.uri.queryParameters['resendAfter'] ?? '',
                  ) ??
                  60,
            ),
            routes: [
              GoRoute(
                path: 'register',
                builder: (_, state) => RegisterScreen(
                  phone: state.uri.queryParameters['phone'] ?? '',
                  code: state.uri.queryParameters['code'] ?? '',
                ),
              ),
            ],
          ),
        ],
      ),
      GoRoute(
        path: '/legal/:doc',
        pageBuilder: (_, state) => MaterialPage(
          fullscreenDialog: true,
          child: LegalScreen(
            doc:
                LegalDoc.values.asNameMap()[state.pathParameters['doc']] ??
                LegalDoc.terms,
          ),
        ),
      ),
      GoRoute(
        path: Routes.setupProfile,
        builder: (_, _) => const SetupProfileScreen(),
      ),
      StatefulShellRoute.indexedStack(
        builder: (_, _, shell) => TabShell(shell: shell),
        branches: [
          for (final (path, screen) in [
            (Routes.explore, const ExploreScreen()),
            (Routes.flights, const FlightsScreen()),
            (Routes.trips, const TripsScreen()),
            (Routes.notifications, const NotificationsScreen()),
            (Routes.profile, const ProfileScreen()),
          ])
            StatefulShellBranch(
              routes: [
                GoRoute(
                  path: path,
                  builder: (_, _) => screen,
                  routes: [
                    if (path == Routes.explore)
                      GoRoute(
                        path: 'courses/:courseId',
                        builder: (_, s) => CourseDetailScreen(
                          courseId: s.pathParameters['courseId']!,
                        ),
                        routes: [
                          GoRoute(
                            path: 'create-flight',
                            builder: (_, s) => CreateFlightScreen(
                              courseId: s.pathParameters['courseId']!,
                            ),
                          ),
                          _flightRoute('flights/:flightId'),
                        ],
                      ),
                    if (path == Routes.flights) ...[
                      // Before ':flightId' so that "create" is not read as an id.
                      GoRoute(
                        path: 'create',
                        builder: (_, _) => const CreateFlightScreen(),
                      ),
                      _flightRoute(':flightId'),
                    ],
                    // Flights opened from Trips or Notifications stay in that tab.
                    if (path == Routes.trips || path == Routes.notifications)
                      _flightRoute('flights/:flightId'),
                    if (path == Routes.profile)
                      GoRoute(
                        path: 'blocked',
                        builder: (_, _) => const BlockedUsersScreen(),
                      ),
                  ],
                ),
              ],
            ),
        ],
      ),
      // Component sample screen (T03), dev builds only.
      if (kDebugMode)
        GoRoute(path: Routes.uiKit, builder: (_, _) => const UiKitScreen()),
    ],
  );
  ref.onDispose(router.dispose);
  return router;
});
