import 'dart:convert';

import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:flygolf/auth/session.dart';
import 'package:flygolf/components/ui/ui.dart';
import 'package:flygolf/flights/attendance_screen.dart';
import 'package:flygolf/flights/flight_detail_screen.dart';
import 'package:flygolf/i18n/strings.g.dart';
import 'package:flygolf/moderation/report_block_sheet.dart';
import 'package:flygolf/theme/theme.dart';
import 'package:go_router/go_router.dart';
import 'package:material_ui/material_ui.dart';

import '../support/courses_fixture.dart';
import '../support/fake_adapter.dart';
import '../support/fake_flight_api.dart';

class _Session extends SessionController {
  @override
  SessionState build() => const SessionState(loading: false);
}

/// Flight details under `/flights/:id` with the attendance screen, on [FakeFlightApi].
Future<FakeFlightApi> pump(
  WidgetTester tester,
  FakeFlightApi api,
  String flightId, {
  AppLocale locale = AppLocale.vi,
}) async {
  LocaleSettings.setLocaleSync(locale);
  tester.view.physicalSize = const Size(1200, 3000);
  tester.view.devicePixelRatio = 3;
  addTearDown(tester.view.reset);
  final adapter = FakeAdapter(api.handle);
  final router = GoRouter(
    initialLocation: '/flights/$flightId',
    routes: [
      GoRoute(
        path: '/flights',
        builder: (_, _) => const Text('flight list'),
        routes: [
          GoRoute(
            path: ':flightId',
            builder: (_, s) =>
                FlightDetailScreen(flightId: s.pathParameters['flightId']!),
            routes: [
              GoRoute(
                path: 'attendance',
                builder: (_, s) =>
                    AttendanceScreen(flightId: s.pathParameters['flightId']!),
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
        ...await apiOverrides(adapter),
        sessionProvider.overrideWith(_Session.new),
      ],
      child: TranslationProvider(
        child: MaterialApp.router(theme: buildTheme(), routerConfig: router),
      ),
    ),
  );
  await tester.pumpAndSettle();
  return api;
}

Future<void> tapKey(WidgetTester tester, Key key) async {
  final f = find.byKey(key);
  await tester.ensureVisible(f);
  await tester.pumpAndSettle();
  await tester.tap(f);
  await tester.pumpAndSettle();
}

Future<void> tapText(WidgetTester tester, String text) async {
  final f = find.text(text).last;
  await tester.ensureVisible(f);
  await tester.pumpAndSettle();
  await tester.tap(f);
  await tester.pumpAndSettle();
}

Map<String, Object?> lastBody(FakeFlightApi api, String pathPart) {
  final o = api.requests.lastWhere(
    (r) => r.method == 'POST' && r.path.contains(pathPart),
  );
  return (jsonDecode(o.data as String) as Map).cast<String, Object?>();
}

void main() {
  final vi = AppLocale.vi.buildSync();

  group('Ghi nhận buổi chơi (T18.S5)', () {
    FakeFlight pastFlight(FakeFlightApi api) => api.seedFlight(
      status: 'ready',
      teeIn: const Duration(hours: -3),
      deadlineIn: const Duration(hours: -5),
      members: [
        (FakeFlightApi.golfer, 'accepted'),
        (FakeFlightApi.otherGolfer, 'accepted'),
      ],
    );

    testWidgets('UI-05: the Host sees the button and the reminder', (
      tester,
    ) async {
      final api = FakeFlightApi()..viewerId = FakeFlightApi.host.id;
      final f = pastFlight(api);
      await pump(tester, api, f.id);
      expect(find.text(vi.flight.banner.attendanceDue), findsOneWidget);
      expect(find.byKey(const ValueKey('record-attendance')), findsOneWidget);
    });

    testWidgets('UI-05: a member does not see the button', (tester) async {
      final api = FakeFlightApi();
      final f = pastFlight(api);
      await pump(tester, api, f.id);
      expect(find.byKey(const ValueKey('record-attendance')), findsNothing);
      expect(find.text(vi.flight.banner.attendanceDue), findsNothing);
    });

    testWidgets(
      'UI-06/UI-07: save stays off until everyone is chosen; saving completes the Flight',
      (tester) async {
        final api = FakeFlightApi()..viewerId = FakeFlightApi.host.id;
        final f = pastFlight(api);
        await pump(tester, api, f.id);
        await tapKey(tester, const ValueKey('record-attendance'));
        expect(find.text(vi.attendance.title), findsWidgets);

        AppButton save() => tester.widget<AppButton>(
          find.byKey(const ValueKey('save-attendance')),
        );
        expect(save().disabled, isTrue);

        final ids = f.members.map((m) => m.id).toList();
        for (final (i, id) in ids.indexed) {
          final seg = find.byKey(ValueKey('attendance-$id'));
          await tester.ensureVisible(seg);
          await tester.tap(
            find.descendant(
              of: seg,
              matching: find.text(
                i == 2 ? vi.attendance.noShow : vi.attendance.attended,
              ),
            ),
          );
          await tester.pumpAndSettle();
          if (i < ids.length - 1) expect(save().disabled, isTrue);
        }
        expect(save().disabled, isFalse);
        await tapKey(tester, const ValueKey('save-attendance'));

        final body = lastBody(api, '/attendance');
        final items = (body['items'] as List).cast<Map<String, Object?>>();
        expect(items, hasLength(3));
        expect(
          items.firstWhere((it) => it['memberId'] == ids[2])['status'],
          'no_show',
        );
        expect(f.status, 'completed');
        // Back on the details: the record and who made it.
        expect(find.text(vi.flight.banner.completed), findsOneWidget);
        expect(find.textContaining('Host Minh'), findsWidgets);
        expect(
          find.text(vi.flight.members.noShow),
          findsNothing,
        ); // tag is in a TextSpan
      },
    );

    testWidgets('UI-08: editing starts from the saved choices', (tester) async {
      final api = FakeFlightApi()..viewerId = FakeFlightApi.host.id;
      final f = pastFlight(api);
      f.status = 'completed';
      f.attendanceRecordedAt = DateTime.now().subtract(
        const Duration(hours: 1),
      );
      f.attendanceRecordedBy = FakeFlightApi.host.id;
      for (final m in f.members) {
        m.status = 'attended';
      }
      await pump(tester, api, f.id);
      expect(find.text(vi.flight.action.editAttendance), findsOneWidget);
      await tapKey(tester, const ValueKey('record-attendance'));
      expect(find.text(vi.attendance.editHint), findsOneWidget);
      expect(
        tester
            .widget<AppButton>(find.byKey(const ValueKey('save-attendance')))
            .disabled,
        isFalse,
      );
    });

    testWidgets('UI-09: 409 keeps the screen and explains why', (tester) async {
      final api = FakeFlightApi()..viewerId = FakeFlightApi.host.id;
      final f = pastFlight(api);
      await pump(tester, api, f.id);
      await tapKey(tester, const ValueKey('record-attendance'));
      for (final m in f.members) {
        final seg = find.byKey(ValueKey('attendance-${m.id}'));
        await tester.ensureVisible(seg);
        await tester.tap(
          find.descendant(of: seg, matching: find.text(vi.attendance.attended)),
        );
        await tester.pumpAndSettle();
      }
      api.failNext('POST', '/attendance', status: 409, code: 'INVALID_STATE');
      await tapKey(tester, const ValueKey('save-attendance'));
      expect(find.text(vi.attendance.notAllowed), findsWidgets);
      expect(find.byKey(const ValueKey('save-attendance')), findsOneWidget);
    });
  });

  group('Báo cáo và chặn (T18.S8)', () {
    testWidgets('UI-10: no actions on my own row; the others have them', (
      tester,
    ) async {
      final api = FakeFlightApi();
      final f = api.seedFlight(
        members: [
          (FakeFlightApi.golfer, 'accepted'),
          (FakeFlightApi.otherGolfer, 'accepted'),
        ],
      );
      await pump(tester, api, f.id);
      final mine = f.members.firstWhere(
        (m) => m.userId == FakeFlightApi.golfer.id,
      );
      expect(find.byKey(ValueKey('member-actions-${mine.id}')), findsNothing);
      expect(
        find.byKey(ValueKey('member-actions-${f.members.first.id}')),
        findsOneWidget,
      );
    });

    testWidgets('UI-11: report a member with a quick reason and detail', (
      tester,
    ) async {
      final api = FakeFlightApi();
      final f = api.seedFlight(
        members: [
          (FakeFlightApi.golfer, 'accepted'),
          (FakeFlightApi.otherGolfer, 'accepted'),
        ],
      );
      await pump(tester, api, f.id);
      final other = f.members.firstWhere(
        (m) => m.userId == FakeFlightApi.otherGolfer.id,
      );
      await tapKey(tester, ValueKey('member-actions-${other.id}'));
      await tapKey(tester, const ValueKey('report-user'));
      // Nothing chosen: asks for a reason, sends nothing.
      await tapKey(tester, const ValueKey('send-report'));
      expect(find.text(vi.moderation.reasonRequired), findsOneWidget);
      expect(api.reports, isEmpty);

      await tapKey(tester, const ValueKey('reason-spam'));
      await tester.enterText(find.byType(TextField).last, 'Mời mua gậy');
      await tapKey(tester, const ValueKey('send-report'));
      expect(api.reports.single['targetType'], 'user');
      expect(api.reports.single['targetId'], FakeFlightApi.otherGolfer.id);
      expect(
        api.reports.single['reason'],
        '${vi.moderation.reasons.spam}: Mời mua gậy',
      );
      expect(find.text(vi.moderation.reported), findsOneWidget);
    });

    testWidgets('UI-12: too many reports shows the rate-limit message', (
      tester,
    ) async {
      final api = FakeFlightApi();
      final f = api.seedFlight(members: [(FakeFlightApi.golfer, 'accepted')]);
      await pump(tester, api, f.id);
      await tapKey(tester, const ValueKey('report-flight'));
      await tapKey(tester, const ValueKey('reason-other'));
      api.failNext('POST', '/reports', status: 429, code: 'RATE_LIMITED');
      await tapKey(tester, const ValueKey('send-report'));
      expect(api.reports, isEmpty);
      expect(find.byKey(const ValueKey('send-report')), findsOneWidget);
      expect(find.byType(SnackBar), findsOneWidget);
    });

    testWidgets('UI-13: blocking a member keeps the Flight open', (
      tester,
    ) async {
      final api = FakeFlightApi();
      final f = api.seedFlight(
        members: [
          (FakeFlightApi.golfer, 'accepted'),
          (FakeFlightApi.otherGolfer, 'accepted'),
        ],
      );
      await pump(tester, api, f.id);
      final other = f.members.firstWhere(
        (m) => m.userId == FakeFlightApi.otherGolfer.id,
      );
      await tapKey(tester, ValueKey('member-actions-${other.id}'));
      await tapKey(tester, const ValueKey('block-user'));
      await tapKey(tester, const ValueKey('confirm-block'));
      expect(
        api.blocks,
        contains((FakeFlightApi.golfer.id, FakeFlightApi.otherGolfer.id)),
      );
      expect(find.text(vi.flight.title), findsOneWidget);
    });

    testWidgets(
      'UI-13: blocking the Host leaves the Flight, which is now hidden',
      (tester) async {
        final api = FakeFlightApi();
        final f = api.seedFlight(members: [(FakeFlightApi.golfer, 'accepted')]);
        await pump(tester, api, f.id);
        await tapKey(tester, ValueKey('member-actions-${f.members.first.id}'));
        await tapKey(tester, const ValueKey('block-user'));
        await tapKey(tester, const ValueKey('confirm-block'));
        expect(
          api.blocks,
          contains((FakeFlightApi.golfer.id, FakeFlightApi.host.id)),
        );
        expect(find.text('flight list'), findsOneWidget);
      },
    );

    test('composeReportReason joins, trims and caps the text', () {
      expect(composeReportReason(null, '  '), isNull);
      expect(composeReportReason('Spam', ''), 'Spam');
      expect(composeReportReason(null, ' hi '), 'hi');
      expect(composeReportReason('Spam', 'x'), 'Spam: x');
      expect(composeReportReason(null, 'a' * 600)!.length, 500);
    });
  });

  testWidgets('UI-16: withdraw sends the optional reason (T18.S2)', (
    tester,
  ) async {
    final api = FakeFlightApi();
    final f = api.seedFlight(members: [(FakeFlightApi.golfer, 'accepted')]);
    await pump(tester, api, f.id);
    await tapText(tester, vi.flight.action.withdraw);
    await tester.enterText(find.byType(TextField).last, 'Bận việc');
    await tapText(tester, vi.flight.withdraw.confirm);
    expect(lastBody(api, '/withdraw')['reason'], 'Bận việc');
    expect(f.lastWithdrawReason, 'Bận việc');
    expect(find.text(vi.flight.withdraw.done), findsOneWidget);
  });
}
