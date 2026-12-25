import 'package:dio/dio.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:flygolf/api/generated/fly_golf_api.dart';
import 'package:flygolf/auth/session.dart';
import 'package:flygolf/i18n/strings.g.dart';
import 'package:flygolf/theme/theme.dart';
import 'package:flygolf/trips/trips.dart';
import 'package:flygolf/trips/trips_screen.dart';
import 'package:go_router/go_router.dart';
import 'package:material_ui/material_ui.dart';

import '../support/courses_fixture.dart';
import '../support/fake_adapter.dart';

const _me = Me(
  id: Uuid('00000000-0000-4000-8000-0000000000a2'),
  displayName: 'Golfer Lan',
  avatarUrl: null,
  roles: [],
);

class _Session extends SessionController {
  @override
  SessionState build() => const SessionState(loading: false, me: _me);
}

Map<String, Object?> trip(
  int i, {
  String role = 'member',
  String me = 'accepted',
  String status = 'recruiting',
  String? needsAction,
  Duration teeIn = const Duration(days: 2),
  String? cancelReason,
  bool recorded = false,
}) {
  final id = '00000000-0000-4000-8000-f${i.toString().padLeft(11, '0')}';
  return {
    'flight': {
      'id': id,
      'course': {
        'id': '00000000-0000-4000-8000-c00000000001',
        'name': 'Sân Golf $i',
        'area': {
          'id': '00000000-0000-4000-8000-a00000000001',
          'name': 'TP.HCM',
          'city': 'TP.HCM',
        },
      },
      'teeTime': DateTime.now().add(teeIn).toUtc().toIso8601String(),
      'audience': 'single_join',
      'capacity': 4,
      'minPlayers': 2,
      'companionsCount': 0,
      'acceptedCount': 3,
      'openSlots': 1,
      'status': status,
      'belowMinimum': false,
      'recruitDeadline': DateTime.now()
          .add(teeIn - const Duration(hours: 12))
          .toUtc()
          .toIso8601String(),
      'host': {
        'id': '00000000-0000-4000-8000-0000000000b1',
        'displayName': 'Host Minh',
        'avatarUrl': null,
      },
      'courseRequestStatus': null,
      'viewerRole': role == 'host' ? 'host' : 'member',
      'cancelReason': cancelReason,
      'attendanceRecordedBy': recorded
          ? {
              'id': '00000000-0000-4000-8000-0000000000b1',
              'displayName': 'Host Minh',
              'avatarUrl': null,
            }
          : null,
      'attendanceRecordedAt': recorded
          ? DateTime.now()
                .subtract(const Duration(hours: 1))
                .toUtc()
                .toIso8601String()
          : null,
    },
    'myRole': role,
    'myMemberStatus': me,
    'needsAction': needsAction,
  };
}

/// In-memory `/me/trips`. [status] 404 plays the API before SE1 ships the endpoint.
class FakeTrips {
  FakeTrips(this.tabs, {this.needsActionCount = 0});

  final Map<String, List<Map<String, Object?>>> tabs;
  int needsActionCount;
  int status = 200;
  final requests = <RequestOptions>[];

  Future<(int, Object?)> handle(RequestOptions o) async {
    requests.add(o);
    if (!o.path.endsWith('/me/trips')) {
      return (404, {'code': 'NOT_FOUND', 'message': ''});
    }
    if (status != 200) {
      return (
        status,
        {'code': status == 404 ? 'NOT_FOUND' : 'INTERNAL_ERROR', 'message': ''},
      );
    }
    final tab = o.queryParameters['tab'] as String;
    final size = int.parse('${o.queryParameters['pageSize'] ?? 20}');
    final items = tabs[tab] ?? const [];
    return (
      200,
      {
        'page': 1,
        'pageSize': size,
        'total': items.length,
        'needsActionCount': needsActionCount,
        'items': items.take(size).toList(),
      },
    );
  }
}

Future<ProviderContainer> pump(WidgetTester tester, FakeTrips api) async {
  LocaleSettings.setLocaleSync(AppLocale.vi);
  tester.view.physicalSize = const Size(1200, 3600);
  tester.view.devicePixelRatio = 3;
  addTearDown(tester.view.reset);
  final router = GoRouter(
    initialLocation: '/trips',
    routes: [
      GoRoute(path: '/flights', builder: (_, _) => const Text('flight tab')),
      GoRoute(
        path: '/trips',
        builder: (_, _) => const MyTripsScreen(),
        routes: [
          GoRoute(
            path: 'flights/:flightId',
            builder: (_, s) => Text('flight ${s.pathParameters['flightId']}'),
            routes: [
              GoRoute(
                path: 'attendance',
                builder: (_, s) =>
                    Text('attendance ${s.pathParameters['flightId']}'),
              ),
            ],
          ),
        ],
      ),
    ],
  );
  await tester.pumpWidget(
    ProviderScope(
      overrides: [
        ...await apiOverrides(FakeAdapter(api.handle)),
        sessionProvider.overrideWith(_Session.new),
      ],
      child: TranslationProvider(
        child: MaterialApp.router(theme: buildTheme(), routerConfig: router),
      ),
    ),
  );
  await tester.pumpAndSettle();
  return ProviderScope.containerOf(tester.element(find.byType(MyTripsScreen)));
}

void main() {
  final vi = AppLocale.vi.buildSync();

  testWidgets('UI-22: "Needs you" on top, roles and the badge count', (
    tester,
  ) async {
    final api = FakeTrips({
      'upcoming': [
        trip(1, role: 'host'),
        trip(2, me: 'requested'),
        trip(3, needsAction: 'course_change_proposed', role: 'host'),
      ],
    }, needsActionCount: 2);
    final c = await pump(tester, api);
    expect(find.text(vi.trips.needsYou), findsOneWidget);
    expect(find.text(vi.trips.others), findsOneWidget);
    expect(
      tester.getTopLeft(find.text('Sân Golf 3 · TP.HCM')).dy,
      lessThan(tester.getTopLeft(find.text('Sân Golf 1 · TP.HCM')).dy),
    );
    expect(find.text(vi.trips.action.course_change_proposed), findsOneWidget);
    expect(find.text(vi.trips.role.host), findsNWidgets(2));
    expect(find.text(vi.trips.role.requested), findsOneWidget);
    // Flight status tag with text (BR-06).
    expect(find.text(vi.statusTag.flight.recruiting), findsNWidgets(3));
    expect(c.read(tripsBadgeProvider), 2);
  });

  testWidgets('UI-22: Played shows the outcome; Cancelled says why', (
    tester,
  ) async {
    const past = Duration(days: -2);
    final api = FakeTrips({
      'played': [
        trip(
          1,
          me: 'attended',
          teeIn: past,
          status: 'completed',
          recorded: true,
        ),
        trip(
          2,
          role: 'host',
          teeIn: past,
          status: 'ready',
          needsAction: 'record_attendance',
        ),
      ],
      'cancelled': [
        trip(3, status: 'cancelled', cancelReason: 'Trời mưa'),
        trip(4, me: 'withdrawn'),
        trip(5, me: 'declined'),
        trip(6, me: 'requested', teeIn: past),
      ],
    });
    await pump(tester, api);
    await tester.tap(find.text(vi.trips.tab.played));
    await tester.pumpAndSettle();
    expect(find.text(vi.trips.youAttended), findsOneWidget);
    expect(find.textContaining('Host Minh ghi nhận lúc'), findsOneWidget);
    expect(find.text(vi.trips.notRecorded), findsOneWidget);
    // Record attendance opens the attendance screen directly.
    await tester.tap(find.text(vi.trips.action.record_attendance));
    await tester.pumpAndSettle();
    expect(
      find.text('attendance 00000000-0000-4000-8000-f00000000002'),
      findsOneWidget,
    );
  });

  testWidgets('UI-22: Cancelled tab reasons', (tester) async {
    final api = FakeTrips({
      'cancelled': [
        trip(3, status: 'cancelled', cancelReason: 'Trời mưa'),
        trip(4, me: 'withdrawn'),
        trip(5, me: 'declined'),
        trip(6, me: 'requested', teeIn: const Duration(days: -1)),
      ],
    });
    await pump(tester, api);
    await tester.tap(find.text(vi.trips.tab.cancelled));
    await tester.pumpAndSettle();
    expect(find.text(vi.trips.flightCancelled), findsOneWidget);
    expect(find.text(vi.trips.reason(reason: 'Trời mưa')), findsOneWidget);
    expect(find.text(vi.trips.withdrawn), findsOneWidget);
    expect(find.text(vi.trips.declined), findsOneWidget);
    expect(find.text(vi.trips.expired), findsOneWidget);
  });

  testWidgets('tapping a card opens the Flight inside the Trips tab', (
    tester,
  ) async {
    await pump(
      tester,
      FakeTrips({
        'upcoming': [trip(1)],
      }),
    );
    await tester.tap(find.text('Sân Golf 1 · TP.HCM'));
    await tester.pumpAndSettle();
    expect(
      find.text('flight 00000000-0000-4000-8000-f00000000001'),
      findsOneWidget,
    );
  });

  testWidgets(
    'UI-23: each tab has its empty message; Upcoming leads to Flights',
    (tester) async {
      await pump(tester, FakeTrips({}));
      expect(find.text(vi.trips.empty.upcomingTitle), findsOneWidget);
      await tester.tap(find.text(vi.trips.tab.played));
      await tester.pumpAndSettle();
      expect(find.text(vi.trips.empty.playedTitle), findsOneWidget);
      await tester.tap(find.text(vi.trips.tab.cancelled));
      await tester.pumpAndSettle();
      expect(find.text(vi.trips.empty.cancelledTitle), findsOneWidget);
      await tester.tap(find.text(vi.trips.tab.upcoming));
      await tester.pumpAndSettle();
      await tester.tap(find.text(vi.trips.empty.find));
      await tester.pumpAndSettle();
      expect(find.text('flight tab'), findsOneWidget);
    },
  );

  testWidgets('UI-24: an error shows retry, and retry loads the list', (
    tester,
  ) async {
    final api = FakeTrips({
      'upcoming': [trip(1)],
    })..status = 500;
    await pump(tester, api);
    expect(find.text(vi.screenState.errorTitle), findsOneWidget);
    api.status = 200;
    await tester.tap(find.text(vi.common.retry));
    await tester.pumpAndSettle();
    expect(find.text('Sân Golf 1 · TP.HCM'), findsOneWidget);
  });

  testWidgets('no /me/trips on the API yet: the tab keeps its placeholder', (
    tester,
  ) async {
    final api = FakeTrips({})..status = 404;
    final c = await pump(tester, api);
    expect(find.text(vi.placeholder.trips.title), findsOneWidget);
    expect(find.text(vi.trips.empty.upcomingTitle), findsNothing);
    expect(c.read(tripsBadgeProvider), 0);
    // Let the placeholder's short UI timers finish before the tree is torn down.
    await tester.pump(const Duration(seconds: 2));
  });
}
