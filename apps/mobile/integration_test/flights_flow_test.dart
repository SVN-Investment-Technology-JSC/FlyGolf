// Flight screens (T11) against the real local API with seed data (see pre-test.md), fixed OTP 123456:
//   fvm flutter test integration_test/flights_flow_test.dart -d <device> --dart-define=API_URL=...
// The Host (HOST_PHONE) uses the app; the golfer (GOLFER_PHONE) calls the API directly, so one
// device covers both sides. Lines `SHOT:<name>` mark a 3 s pause for taking a screenshot.
import 'package:dio/dio.dart';
import 'package:flutter/gestures.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:flygolf/app/app.dart';
import 'package:flygolf/app/providers.dart';
import 'package:flygolf/app/router.dart';
import 'package:flygolf/i18n/strings.g.dart';
import 'package:flygolf/storage/key_value_store.dart';
import 'package:integration_test/integration_test.dart';
import 'package:material_ui/material_ui.dart';

const hostPhone = String.fromEnvironment(
  'HOST_PHONE',
  defaultValue: '0900000001',
);
const golferPhone = String.fromEnvironment(
  'GOLFER_PHONE',
  defaultValue: '+84911000001',
);
const courseName = String.fromEnvironment(
  'COURSE',
  defaultValue: 'Sân Golf Tân Sơn Nhất',
);

Future<void> waitFor(WidgetTester tester, Finder f, {int seconds = 20}) async {
  for (var i = 0; i < seconds * 10; i++) {
    await tester.pump(const Duration(milliseconds: 100));
    if (f.evaluate().isNotEmpty) {
      await tester.pump(const Duration(milliseconds: 800));
      return;
    }
  }
  final shown = find
      .byType(RichText)
      .evaluate()
      .map((e) => (e.widget as RichText).text.toPlainText())
      .where((s) => s.trim().isNotEmpty)
      .join(' | ');
  // ignore: avoid_print
  print('SHOT:fail');
  for (var i = 0; i < 80; i++) {
    await tester.pump(const Duration(milliseconds: 100));
  }
  throw TestFailure('Không thấy $f sau $seconds giây. Đang hiện: $shown');
}

Future<void> settle(WidgetTester tester, [int ms = 1200]) async {
  for (var i = 0; i < ms ~/ 100; i++) {
    await tester.pump(const Duration(milliseconds: 100));
  }
}

Future<void> shot(WidgetTester tester, String name) async {
  // ignore: avoid_print
  print('SHOT:$name');
  await settle(tester, 3000);
}

Future<void> tapText(WidgetTester tester, String text) async {
  final f = find.text(text).last;
  await tester.ensureVisible(f);
  await settle(tester, 400);
  await tester.tap(f);
  await settle(tester);
}

Future<void> hostMenu(WidgetTester tester, String item) async {
  await tester.tap(find.byTooltip('Tùy chọn của Host'));
  await settle(tester);
  await tapText(tester, item);
}

/// Pull to refresh on the Flight details.
Future<void> pullToRefresh(WidgetTester tester) async {
  final list = find.byType(ListView).first;
  final gesture = await tester.startGesture(
    tester.getTopLeft(list) + const Offset(150, 40),
    kind: PointerDeviceKind.touch,
  );
  await gesture.moveBy(const Offset(0, 300));
  await gesture.up();
  await settle(tester, 2500);
}

/// The golfer's side: plain HTTP calls with their own session.
class Golfer {
  Golfer(String baseUrl)
    : dio = Dio(BaseOptions(baseUrl: baseUrl, validateStatus: (_) => true));

  final Dio dio;

  Future<void> signIn() async {
    await dio.post<Object?>('/auth/otp/request', data: {'phone': golferPhone});
    final r = await dio.post<Map<String, Object?>>(
      '/auth/otp/verify',
      data: {'phone': golferPhone, 'code': '123456', 'client': 'mobile'},
    );
    final tokens = r.data?['tokens'] as Map<String, Object?>?;
    if (tokens == null) throw TestFailure('Golfer sign-in: ${r.data}');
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
}

void main() {
  IntegrationTestWidgetsFlutterBinding.ensureInitialized();

  testWidgets(
    'T11: Host tạo, duyệt, sửa, đóng tuyển, hủy; golfer xin vào, rút',
    (tester) async {
      LocaleSettings.setLocaleSync(AppLocale.vi);
      final container = ProviderContainer(
        overrides: [
          keyValueStoreProvider.overrideWithValue(MemoryKeyValueStore()),
        ],
      );
      addTearDown(container.dispose);
      final golfer = Golfer(container.read(apiUrlProvider));
      await golfer.signIn();

      await tester.pumpWidget(
        UncontrolledProviderScope(
          container: container,
          child: TranslationProvider(child: const FlyGolfApp()),
        ),
      );

      // Host signs in.
      await waitFor(tester, find.text('Chào mừng đến FlyGolf'));
      await tester.enterText(find.byType(TextField).last, hostPhone);
      await tester.pump();
      await tester.tap(find.text('Nhận mã OTP'));
      await waitFor(tester, find.text('Nhập mã xác nhận'));
      await tester.enterText(find.byType(TextField).last, '123456');
      await waitFor(tester, find.text('Khám phá sân'));

      // UI-01/UI-04: Flight tab.
      await tester.tap(find.text('Flight').last);
      await waitFor(tester, find.text('Tạo Flight'));
      await shot(tester, 't11-list');

      // UI-20/UI-25: create from the Flight tab, picking the course.
      await tapText(tester, 'Tạo Flight');
      await waitFor(tester, find.text('Chọn sân'));
      await tapText(tester, 'Chọn sân');
      await waitFor(tester, find.text('Tìm sân theo tên'));
      await tester.enterText(find.byType(TextField).last, courseName);
      await waitFor(tester, find.textContaining('$courseName · '));
      final option = find.textContaining('$courseName · ').last;
      await tester.tap(option);
      await settle(tester);
      await waitFor(tester, find.textContaining('Sân cho phép'));
      final note = 'Integration T11 ${DateTime.now().millisecondsSinceEpoch}';
      await tester.enterText(find.byType(TextField).last, note);
      await settle(tester, 400);
      await shot(tester, 't11-create');
      await tapText(tester, 'Tạo Flight');
      await waitFor(tester, find.text('Chi tiết Flight'));
      final path = container
          .read(routerProvider)
          .routerDelegate
          .currentConfiguration
          .uri
          .path;
      expect(path, startsWith('${Routes.flights}/'));
      final id = path.split('/').last;
      expect(find.text(note), findsOneWidget);
      expect(find.text('Đang tuyển'), findsOneWidget);
      await shot(tester, 't11-detail-host');

      // UI-10 (golfer, API): ask to join.
      await golfer.call('POST', '/flights/$id/join-requests', {
        'message': 'Cho mình vào với',
      });

      // UI-15: Host accepts.
      await pullToRefresh(tester);
      await waitFor(tester, find.text('Yêu cầu tham gia (1)'));
      expect(find.text('Cho mình vào với'), findsOneWidget);
      await shot(tester, 't11-requests');
      await tapText(tester, 'Duyệt');
      await waitFor(tester, find.textContaining('Đã duyệt'));
      expect(find.text('Yêu cầu tham gia (1)'), findsNothing);
      final asMember = await golfer.call('GET', '/flights/$id');
      expect(asMember['viewerRole'], 'member');
      final host = (asMember['members']! as List)
          .cast<Map<String, Object?>>()
          .firstWhere((m) => m['isHost'] == true);
      // BR-10: a member sees the Host's number, or why it is hidden.
      expect(
        host['phone'] != null || host['phoneHiddenReason'] != null,
        isTrue,
      );

      // UI-33: edit without moving the schedule.
      await hostMenu(tester, 'Sửa Flight');
      await waitFor(tester, find.text('Lưu thay đổi'));
      await tester.tap(find.byTooltip('Giảm Số chỗ (kể cả bạn)'));
      await settle(tester, 400);
      await tapText(tester, 'Lưu thay đổi');
      await waitFor(tester, find.text('Đã lưu thay đổi.'));
      final edited = await golfer.call('GET', '/flights/$id');
      expect(edited['capacity'], isA<int>());
      expect(edited['rowVersion'], greaterThan(1));

      // UI-14 (golfer, API): leave.
      await golfer.call('POST', '/flights/$id/withdraw', <String, Object?>{});
      await pullToRefresh(tester);
      await waitFor(tester, find.textContaining('Thành viên (1/'));

      // UI-16, UI-17: close recruiting, then cancel with a reason.
      await hostMenu(tester, 'Đóng tuyển');
      await tapText(tester, 'Đóng tuyển');
      await waitFor(tester, find.text('Host đã ngừng nhận người.'));
      await hostMenu(tester, 'Hủy Flight');
      await tester.enterText(find.byType(TextField).last, 'Thử nghiệm T11');
      await tapText(tester, 'Hủy Flight');
      await waitFor(tester, find.text('Lý do: Thử nghiệm T11'));
      expect(find.byTooltip('Tùy chọn của Host'), findsNothing);
      await shot(tester, 't11-cancelled');
      final cancelled = await golfer.call('GET', '/flights/$id');
      expect(cancelled['status'], 'cancelled');
    },
  );
}
