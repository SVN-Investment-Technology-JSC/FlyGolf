// T18 against the real local API (see docs pre-test), fixed OTP 123456. The Host (HOST_PHONE) uses
// the app; the golfers call the API directly. Flights are seeded beforehand with t18_seed.mjs
// (a past one needs SQL), which prints the dart-defines:
//   fvm flutter test integration_test/t18_flow_test.dart -d <device> --dart-define=API_URL=... \
//     --dart-define=UPCOMING_FLIGHT=<id> --dart-define=PAST_FLIGHT=<id> \
//     --dart-define=GOLFER_ID=<id> --dart-define=GOLFER_NAME=<name>
// Lines `SHOT:<name>` mark a 3 s pause for taking a screenshot.
import 'package:dio/dio.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:flygolf/api/generated/fly_golf_api.dart';
import 'package:flygolf/app/app.dart';
import 'package:flygolf/app/providers.dart';
import 'package:flygolf/app/router.dart';
import 'package:flygolf/flights/attendance_screen.dart';
import 'package:flygolf/i18n/strings.g.dart';
import 'package:flygolf/storage/key_value_store.dart';
import 'package:integration_test/integration_test.dart';
import 'package:material_ui/material_ui.dart';

import 'flights_flow_test.dart' show hostPhone, settle, shot, tapText, waitFor;

const upcomingFlight = String.fromEnvironment('UPCOMING_FLIGHT');
const pastFlight = String.fromEnvironment('PAST_FLIGHT');
const golferId = String.fromEnvironment('GOLFER_ID');
const golferName = String.fromEnvironment('GOLFER_NAME');
const golferPhone = String.fromEnvironment(
  'GOLFER_PHONE',
  defaultValue: '0911000001',
);
const golfer2Phone = String.fromEnvironment(
  'GOLFER2_PHONE',
  defaultValue: '0911000005',
);
const adminPhone = String.fromEnvironment(
  'ADMIN_PHONE',
  defaultValue: '0900000004',
);

/// Another account's side: plain HTTP calls with its own session.
class Account {
  Account(String baseUrl, this.phone)
    : dio = Dio(BaseOptions(baseUrl: baseUrl, validateStatus: (_) => true));

  final Dio dio;
  final String phone;

  Future<void> signIn() async {
    await dio.post<Object?>('/auth/otp/request', data: {'phone': phone});
    final r = await dio.post<Map<String, Object?>>(
      '/auth/otp/verify',
      data: {'phone': phone, 'code': '123456', 'client': 'mobile'},
    );
    final tokens = r.data?['tokens'] as Map<String, Object?>?;
    if (tokens == null) throw TestFailure('$phone sign-in: ${r.data}');
    dio.options.headers['authorization'] = 'Bearer ${tokens['accessToken']}';
  }

  Future<Map<String, Object?>> call(
    String method,
    String path, [
    Object? body,
  ]) async {
    final r = await dio.request<Map<String, Object?>>(
      path,
      data: body,
      options: Options(method: method),
    );
    if ((r.statusCode ?? 0) >= 300) {
      throw TestFailure('$method $path → ${r.statusCode} ${r.data}');
    }
    return r.data ?? const {};
  }

  Future<List<Map<String, Object?>>> items(String path) async =>
      ((await call('GET', path))['items']! as List)
          .cast<Map<String, Object?>>();
}

Future<void> tapKey(WidgetTester tester, Key key) async {
  final f = find.byKey(key);
  // Lazy lists build rows only near the screen: scroll until the row exists.
  if (f.evaluate().isEmpty) {
    await tester.scrollUntilVisible(
      f,
      200,
      scrollable: find.byType(Scrollable).first,
    );
  }
  await tester.ensureVisible(f);
  await settle(tester, 400);
  await tester.tap(f);
  await settle(tester);
}

void main() {
  IntegrationTestWidgetsFlutterBinding.ensureInitialized();

  testWidgets('T18: thông báo, báo cáo, chặn, đổi lịch, ghi nhận đã chơi', (
    tester,
  ) async {
    expect(upcomingFlight, isNotEmpty, reason: 'seed Flights first');
    LocaleSettings.setLocaleSync(AppLocale.vi);
    final vi = AppLocale.vi.buildSync();
    final container = ProviderContainer(
      overrides: [
        keyValueStoreProvider.overrideWithValue(MemoryKeyValueStore()),
      ],
    );
    addTearDown(container.dispose);
    final url = container.read(apiUrlProvider);
    final golfer = Account(url, golferPhone);
    final golfer2 = Account(url, golfer2Phone);
    final admin = Account(url, adminPhone);
    // The Host's own reads go through the app's signed-in client: a second OTP sign-in for the
    // same phone would hit the resend wait and block the app's sign-in.
    final api = container.read(apiClientProvider);
    Future<Map<String, Object?>> hostFlight(String id) => api
        .call((a) => a.flights.getFlight(flightId: Uuid(id)))
        .then((d) => d.toJson());
    Future<List<Map<String, Object?>>> hostBlocks() => api
        .call((a) => a.moderation.listBlockedUsers())
        .then((r) => [for (final b in r.items) b.toJson()]);
    for (final a in [golfer, golfer2, admin]) {
      await a.signIn();
    }
    void go(String location) => container.read(routerProvider).go(location);

    await tester.pumpWidget(
      UncontrolledProviderScope(
        container: container,
        child: TranslationProvider(child: const FlyGolfApp()),
      ),
    );
    await waitFor(tester, find.text('Chào mừng đến FlyGolf'));
    await tester.enterText(find.byType(TextField).last, hostPhone);
    await tester.pump();
    await tester.tap(find.text('Nhận mã OTP'));
    await waitFor(tester, find.text('Nhập mã xác nhận'));
    await tester.enterText(find.byType(TextField).last, '123456');
    await waitFor(tester, find.text('Khám phá sân'));

    // UI-03: golfer2 asks to join; the Host opens the notification.
    await golfer2.call('POST', '/flights/$upcomingFlight/join-requests', {
      'message': 't18',
    });
    await tester.tap(find.text(vi.tabs.notifications).last);
    await waitFor(tester, find.text(vi.notifications.type.member_requested));
    await shot(tester, 't18-inbox');
    await tapText(tester, vi.notifications.type.member_requested);
    await waitFor(tester, find.text(vi.flight.title));
    expect(
      container
          .read(routerProvider)
          .routerDelegate
          .currentConfiguration
          .uri
          .path,
      Routes.notificationFlight(upcomingFlight),
    );
    await shot(tester, 't18-flight-from-inbox');

    // UI-11: report the golfer.
    final detail = await hostFlight(upcomingFlight);
    final members = (detail['members']! as List).cast<Map<String, Object?>>();
    final member = members.firstWhere(
      (m) => (m['user']! as Map)['id'] == golferId && m['status'] == 'accepted',
    );
    await tapKey(tester, ValueKey('member-actions-${member['id']}'));
    await tapKey(tester, const ValueKey('report-user'));
    await tapKey(tester, const ValueKey('reason-spam'));
    final reason = 't18 ${DateTime.now().millisecondsSinceEpoch}';
    await tester.enterText(find.byType(TextField).last, reason);
    await settle(tester, 400);
    await shot(tester, 't18-report');
    await tapKey(tester, const ValueKey('send-report'));
    await waitFor(tester, find.text(vi.moderation.reported));
    final reports = await admin.items('/admin/reports?pageSize=50');
    expect(
      reports.any((r) => '${r['reason']}'.endsWith(reason)),
      isTrue,
      reason: 'admin sees the report',
    );

    // UI-13: block the golfer; then Profile → Blocked → unblock (UI-14).
    await settle(tester, 4000);
    await tapKey(tester, ValueKey('member-actions-${member['id']}'));
    await tapKey(tester, const ValueKey('block-user'));
    await tapKey(tester, const ValueKey('confirm-block'));
    await waitFor(tester, find.text(vi.moderation.blocked(name: golferName)));
    final blocks = await hostBlocks();
    expect(blocks.any((b) => b['userId'] == golferId), isTrue);
    await tester.tap(find.text(vi.tabs.profile).last);
    await waitFor(tester, find.byKey(const ValueKey('open-blocked')));
    await tapKey(tester, const ValueKey('open-blocked'));
    await waitFor(tester, find.text(golferName));
    await shot(tester, 't18-blocked');
    await tapKey(tester, ValueKey('unblock-$golferId'));
    await tapKey(tester, const ValueKey('confirm-unblock'));
    // The Host may have blocked other people before: only the golfer must be gone.
    for (
      var i = 0;
      i < 50 && find.text(golferName).evaluate().isNotEmpty;
      i++
    ) {
      await settle(tester, 200);
    }
    expect(find.text(golferName), findsNothing);
    expect((await hostBlocks()).any((b) => b['userId'] == golferId), isFalse);

    // UI-17: move the day (date picker input mode), warning, member is notified.
    go('${Routes.flight(upcomingFlight)}/edit');
    await waitFor(tester, find.text(vi.createFlight.editTitle));
    final tee = DateTime.parse('${detail['teeTime']}')
        .add(const Duration(days: 1));
    await tapText(tester, vi.createFlight.date);
    await tester.tap(find.byIcon(Icons.edit_outlined));
    await settle(tester);
    final local = tee.toUtc().add(const Duration(hours: 7));
    final typed = MaterialLocalizations.of(
      tester.element(find.byType(DatePickerDialog)),
    ).formatCompactDate(DateTime(local.year, local.month, local.day));
    await tester.enterText(find.byType(TextField).last, typed);
    await settle(tester, 400);
    await tapText(
      tester,
      MaterialLocalizations.of(tester.element(find.byType(DatePickerDialog)))
          .okButtonLabel,
    );
    await tapText(tester, vi.createFlight.save);
    await waitFor(tester, find.text(vi.createFlight.scheduleChange.title));
    await shot(tester, 't18-schedule-warning');
    await tapKey(tester, const ValueKey('confirm-schedule'));
    await waitFor(tester, find.text(vi.createFlight.saved));
    final inbox = await golfer.items('/notifications?pageSize=20');
    expect(
      inbox.any(
        (n) =>
            n['type'] == 'flight_schedule_changed' &&
            (n['payload']! as Map)['flightId'] == upcomingFlight,
      ),
      isTrue,
      reason: 'member gets flight_schedule_changed',
    );

    // UI-07: record who played on the past Flight.
    go(Routes.flight(pastFlight));
    await waitFor(tester, find.byKey(const ValueKey('record-attendance')));
    expect(find.text(vi.flight.banner.attendanceDue), findsOneWidget);
    // The "saved" snackbar from the edit still covers the bottom bar for a few seconds.
    for (
      var i = 0;
      i < 80 && find.byType(SnackBar).evaluate().isNotEmpty;
      i++
    ) {
      await settle(tester, 100);
    }
    await settle(tester);
    await tapKey(tester, const ValueKey('record-attendance'));
    await waitFor(tester, find.byKey(const ValueKey('save-attendance')));
    final past = await hostFlight(pastFlight);
    final pastMembers = (past['members']! as List)
        .cast<Map<String, Object?>>()
        .where((m) => m['status'] == 'accepted');
    for (final m in pastMembers) {
      final seg = find.byKey(ValueKey('attendance-${m['id']}'));
      if (seg.evaluate().isEmpty) {
        // The Flight details stay underneath: scroll the attendance screen's own list.
        await tester.scrollUntilVisible(
          seg,
          200,
          scrollable: find
              .descendant(
                of: find.byType(AttendanceScreen),
                matching: find.byType(Scrollable),
              )
              .first,
        );
      }
      await tester.ensureVisible(seg);
      await tester.tap(
        find.descendant(
          of: seg,
          matching: find.text(
            m['user'] is Map && (m['user']! as Map)['id'] == golferId
                ? vi.attendance.noShow
                : vi.attendance.attended,
          ),
        ),
      );
      await settle(tester, 400);
    }
    await shot(tester, 't18-attendance');
    await tapKey(tester, const ValueKey('save-attendance'));
    await waitFor(tester, find.text(vi.flight.banner.completed));
    expect((await hostFlight(pastFlight))['status'], 'completed');
    await shot(tester, 't18-completed');
  });
}
