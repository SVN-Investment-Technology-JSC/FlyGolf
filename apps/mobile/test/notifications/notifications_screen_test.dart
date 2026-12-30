import 'dart:async';

import 'package:dio/dio.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:flygolf/api/generated/fly_golf_api.dart';
import 'package:flygolf/auth/session.dart';
import 'package:flygolf/i18n/strings.g.dart';
import 'package:flygolf/notifications/notifications.dart';
import 'package:flygolf/notifications/notifications_screen.dart';
import 'package:flygolf/theme/theme.dart';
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

/// In-memory `/notifications` API.
class FakeInbox {
  FakeInbox(this.items);

  final List<Map<String, Object?>> items;
  final requests = <RequestOptions>[];
  int markAllCalls = 0;
  bool fail = false;

  /// Holds `read-all` answers until completed, to test double taps.
  Completer<void>? holdReadAll;

  int get unread => items.where((n) => n['readAt'] == null).length;

  Future<(int, Object?)> handle(RequestOptions o) async {
    requests.add(o);
    final path = Uri.parse(o.path).path;
    if (fail) return (500, {'code': 'INTERNAL_ERROR', 'message': ''});
    if (o.method == 'GET' && path.endsWith('/notifications')) {
      final page = int.parse('${o.queryParameters['page'] ?? 1}');
      final size = int.parse('${o.queryParameters['pageSize'] ?? 20}');
      final slice = items.skip((page - 1) * size).take(size).toList();
      return (
        200,
        {
          'page': page,
          'pageSize': size,
          'total': items.length,
          'unreadCount': unread,
          'items': slice,
        },
      );
    }
    if (o.method == 'POST' && path.endsWith('/read-all')) {
      markAllCalls++;
      await holdReadAll?.future;
      var n = 0;
      for (final i in items) {
        if (i['readAt'] == null) {
          i['readAt'] = '2026-12-24T10:00:00Z';
          n++;
        }
      }
      return (200, {'updatedCount': n});
    }
    final m = RegExp(r'/notifications/([^/]+)/read$').firstMatch(path);
    if (o.method == 'POST' && m != null) {
      final item = items.firstWhere((i) => i['id'] == m.group(1));
      item['readAt'] = '2026-12-24T10:00:00Z';
      return (200, item);
    }
    return (404, {'code': 'NOT_FOUND', 'message': ''});
  }
}

Map<String, Object?> notice(
  int i,
  String type, {
  bool read = false,
  Map<String, Object?> payload = const {},
}) => {
  'id': '00000000-0000-4000-8000-${i.toString().padLeft(12, '0')}',
  'type': type,
  'payload': {
    'flightId': '00000000-0000-4000-8000-f00000000001',
    'courseName': 'Sân Golf Tân Sơn Nhất',
    'teeTime': '2026-12-26T23:30:00Z',
    ...payload,
  },
  'readAt': read ? '2026-12-24T09:00:00Z' : null,
  'createdAt': '2026-12-24T08:${(i % 60).toString().padLeft(2, '0')}:00Z',
};

Future<void> pump(WidgetTester tester, FakeInbox inbox) async {
  LocaleSettings.setLocaleSync(AppLocale.vi);
  tester.view.physicalSize = const Size(1200, 3000);
  tester.view.devicePixelRatio = 3;
  addTearDown(tester.view.reset);
  final adapter = FakeAdapter(inbox.handle);
  final router = GoRouter(
    initialLocation: '/notifications',
    routes: [
      GoRoute(
        path: '/notifications',
        builder: (_, _) => const NotificationsScreen(),
        routes: [
          GoRoute(
            path: 'flights/:flightId',
            builder: (_, s) => Text('flight ${s.pathParameters['flightId']}'),
          ),
        ],
      ),
    ],
  );
  await tester.pumpWidget(
    ProviderScope(
      overrides: [
        ...await apiOverrides(adapter),
        sessionProvider.overrideWith(_Session.new),
      ],
      child: TranslationProvider(
        child: MaterialApp.router(theme: buildTheme(), routerConfig: router),
      ),
    ),
  );
  await tester.pumpAndSettle();
}

void main() {
  final vi = AppLocale.vi.buildSync();
  final en = AppLocale.en.buildSync();

  testWidgets('UI-01: empty inbox shows its message', (tester) async {
    await pump(tester, FakeInbox([]));
    expect(find.text(vi.notifications.emptyTitle), findsOneWidget);
    expect(find.byKey(const ValueKey('read-all')), findsNothing);
  });

  testWidgets('UI-01: an error shows retry, and retry loads the list', (
    tester,
  ) async {
    final inbox = FakeInbox([notice(1, 'member_accepted')])..fail = true;
    await pump(tester, inbox);
    expect(find.text(vi.screenState.errorTitle), findsOneWidget);
    inbox.fail = false;
    await tester.tap(find.text(vi.common.retry));
    await tester.pumpAndSettle();
    expect(find.text(vi.notifications.type.member_accepted), findsOneWidget);
  });

  testWidgets(
    'UI-02: every type has its own line; an unknown type does not break',
    (tester) async {
      const types = [
        'member_requested',
        'member_accepted',
        'member_declined',
        'member_declined_expired',
        'member_withdrawn',
        'flight_cancelled',
        'flight_schedule_changed',
        'flight_reminder_24h',
        'recruitment_expired',
        'course_request_new',
        'course_request_confirmed',
        'course_request_rejected',
        'course_request_proposed_time',
        'course_request_proposal_accepted',
        'course_request_revoked',
        'course_request_cancelled_by_host',
      ];
      final inbox = FakeInbox([
        for (final (i, t) in types.indexed) notice(i + 1, t, read: true),
        notice(99, 'something_new', read: true),
      ]);
      await pump(tester, inbox);
      for (final t in types) {
        final text = vi['notifications.type.$t'];
        expect(text, isA<String>(), reason: 'vi text for $t');
        expect(en['notifications.type.$t'], isA<String>(), reason: 'en $t');
        await tester.scrollUntilVisible(find.text(text as String), 200);
        expect(find.text(text), findsOneWidget);
      }
      await tester.scrollUntilVisible(
        find.text(vi.notifications.typeUnknown),
        200,
      );
      expect(find.text(vi.notifications.typeUnknown), findsOneWidget);
    },
  );

  testWidgets('UI-02: reason and proposed time are shown under the line', (
    tester,
  ) async {
    await pump(
      tester,
      FakeInbox([
        notice(1, 'flight_cancelled', payload: {'reason': 'Trời mưa'}),
        notice(
          2,
          'course_request_proposed_time',
          payload: {'proposedTeeTime': '2026-12-27T00:00:00Z'},
        ),
      ]),
    );
    expect(
      find.text(vi.notifications.reason(reason: 'Trời mưa')),
      findsOneWidget,
    );
    expect(find.textContaining('Giờ sân đề xuất'), findsOneWidget);
    expect(find.textContaining('Sân Golf Tân Sơn Nhất'), findsNWidgets(2));
  });

  testWidgets('UI-03: tapping marks it read and opens the Flight', (
    tester,
  ) async {
    final inbox = FakeInbox([
      notice(1, 'member_accepted'),
      notice(2, 'flight_cancelled'),
    ]);
    await pump(tester, inbox);
    await tester.tap(find.text(vi.notifications.type.member_accepted));
    await tester.pumpAndSettle();
    expect(
      find.text('flight 00000000-0000-4000-8000-f00000000001'),
      findsOneWidget,
    );
    expect(
      inbox.requests.where(
        (o) => o.method == 'POST' && o.path.endsWith('/read'),
      ),
      hasLength(1),
    );
    expect(inbox.items.first['readAt'], isNotNull);
  });

  testWidgets('UI-04: "read all" sends one request on a double tap', (
    tester,
  ) async {
    final inbox = FakeInbox([
      for (var i = 1; i <= 3; i++) notice(i, 'member_requested'),
    ])..holdReadAll = Completer<void>();
    await pump(tester, inbox);
    final button = find.byKey(const ValueKey('read-all'));
    await tester.tap(button);
    await tester.pump();
    await tester.tap(button, warnIfMissed: false);
    await tester.pump();
    inbox.holdReadAll!.complete();
    await tester.pumpAndSettle();
    expect(inbox.markAllCalls, 1);
    expect(find.byKey(const ValueKey('read-all')), findsNothing);
  });

  testWidgets('the unread count follows reads', (tester) async {
    final inbox = FakeInbox([
      notice(1, 'member_accepted'),
      notice(2, 'member_requested'),
    ]);
    await pump(tester, inbox);
    final container = ProviderScope.containerOf(
      tester.element(find.byType(NotificationsScreen)),
    );
    expect(container.read(unreadNotificationsProvider), 2);
    await tester.tap(find.text(vi.notifications.type.member_accepted));
    await tester.pumpAndSettle();
    expect(container.read(unreadNotificationsProvider), 1);
  });

  test('notificationLines skips missing fields', () {
    final n = NotificationItem.fromJson({
      'id': '00000000-0000-4000-8000-000000000001',
      'type': 'recruitment_expired',
      'payload': {'flightId': 'x'},
      'readAt': null,
      'createdAt': '2026-12-24T08:00:00Z',
    });
    expect(notificationLines(n, AppLocale.vi.buildSync()), isEmpty);
    expect(notificationFlightId(n), 'x');
  });
}
