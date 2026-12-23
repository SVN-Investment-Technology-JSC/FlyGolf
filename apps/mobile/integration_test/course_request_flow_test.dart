// Course request (T17) against the real local API with seed data, fixed OTP 123456:
//   fvm flutter test integration_test/course_request_flow_test.dart -d <device> \
//     --dart-define=API_URL=... --dart-define=COURSE='Sân Mẫu FlyGolf'
// The Host (HOST_PHONE) uses the app; the course partner (PARTNER_PHONE, who must manage COURSE)
// calls the API directly, so one device covers both sides. Lines `SHOT:<name>` mark a 3 s pause
// for taking a screenshot.
import 'package:dio/dio.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:flygolf/app/app.dart';
import 'package:flygolf/app/providers.dart';
import 'package:flygolf/app/router.dart';
import 'package:flygolf/i18n/strings.g.dart';
import 'package:flygolf/storage/key_value_store.dart';
import 'package:integration_test/integration_test.dart';
import 'package:material_ui/material_ui.dart';

import 'flights_flow_test.dart'
    show
        courseName,
        hostMenu,
        hostPhone,
        pullToRefresh,
        settle,
        shot,
        tapText,
        waitFor;

const partnerPhone = String.fromEnvironment(
  'PARTNER_PHONE',
  defaultValue: '+84900000002',
);

/// The course partner's side: plain HTTP calls with their own session.
class Partner {
  Partner(String baseUrl)
    : dio = Dio(BaseOptions(baseUrl: baseUrl, validateStatus: (_) => true));

  final Dio dio;

  Future<void> signIn() async {
    await dio.post<Object?>('/auth/otp/request', data: {'phone': partnerPhone});
    final r = await dio.post<Map<String, Object?>>(
      '/auth/otp/verify',
      data: {'phone': partnerPhone, 'code': '123456', 'client': 'mobile'},
    );
    final tokens = r.data?['tokens'] as Map<String, Object?>?;
    if (tokens == null) throw TestFailure('Partner sign-in: ${r.data}');
    dio.options.headers['authorization'] = 'Bearer ${tokens['accessToken']}';
  }

  Future<Map<String, Object?>> call(
    String method,
    String path, [
    Object? body,
    Map<String, Object?>? query,
  ]) async {
    final r = await dio.request<Map<String, Object?>>(
      path,
      data: body,
      queryParameters: query,
      options: Options(method: method),
    );
    if ((r.statusCode ?? 0) >= 300) {
      throw TestFailure('$method $path → ${r.statusCode} ${r.data}');
    }
    return r.data ?? const {};
  }

  /// The pending request of Flight [flightId] at one of the partner's courses.
  Future<Map<String, Object?>> pendingFor(String flightId) async {
    final page = await call('GET', '/partner/course-requests', null, {
      'status': 'pending',
      'pageSize': 50,
    });
    final items = (page['items']! as List).cast<Map<String, Object?>>();
    return items.firstWhere(
      (i) => (i['flight']! as Map<String, Object?>)['id'] == flightId,
      orElse: () => throw TestFailure('No pending request for $flightId'),
    );
  }
}

void main() {
  IntegrationTestWidgetsFlutterBinding.ensureInitialized();

  testWidgets(
    'T17: Host gửi yêu cầu sân; sân đề xuất giờ khác; Host nhận giờ mới',
    (tester) async {
      LocaleSettings.setLocaleSync(AppLocale.vi);
      final container = ProviderContainer(
        overrides: [
          keyValueStoreProvider.overrideWithValue(MemoryKeyValueStore()),
        ],
      );
      addTearDown(container.dispose);
      final partner = Partner(container.read(apiUrlProvider));
      await partner.signIn();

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

      // Host creates a Flight at the partner's course.
      await tester.tap(find.text('Flight').last);
      await waitFor(tester, find.text('Tạo Flight'));
      await tapText(tester, 'Tạo Flight');
      await waitFor(tester, find.text('Chọn sân'));
      await tapText(tester, 'Chọn sân');
      await waitFor(tester, find.text('Tìm sân theo tên'));
      await tester.enterText(find.byType(TextField).last, courseName);
      await waitFor(tester, find.textContaining('$courseName · '));
      await tester.tap(find.textContaining('$courseName · ').last);
      await settle(tester);
      await waitFor(tester, find.textContaining('Sân cho phép'));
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
      expect(find.text('Chưa gửi yêu cầu sân'), findsOneWidget);

      // Host sends the course request (consent ticked, with a note).
      await tapText(tester, 'Gửi yêu cầu sân');
      await waitFor(tester, find.textContaining('Gửi yêu cầu cho'));
      await tester.enterText(find.byType(TextField).last, 'Cần thuê xe điện');
      await tapText(
        tester,
        'Đồng ý để sân thấy số điện thoại của tôi để liên hệ xác nhận',
      );
      await shot(tester, 't17-send-sheet');
      await tapText(tester, 'Gửi yêu cầu');
      await waitFor(tester, find.text('Đã gửi yêu cầu cho sân.'));
      expect(find.text('Chờ sân xác nhận'), findsWidgets);
      await shot(tester, 't17-pending');

      // Partner (API) proposes a time 30 minutes later.
      final request = await partner.pendingFor(id);
      expect(request['note'], 'Cần thuê xe điện');
      final requested = DateTime.parse(request['requestedTeeTime']! as String);
      await partner.call(
        'POST',
        '/partner/course-requests/${request['id']}/propose-time',
        {
          'proposedTeeTime': requested
              .add(const Duration(minutes: 30))
              .toUtc()
              .toIso8601String(),
          'partnerNote': 'Khung giờ này đã kín',
        },
      );

      // Host sees the proposal and takes the new time.
      // The send button sits mid-screen, so the list may be scrolled: go back to the top first,
      // otherwise the pull only scrolls and never reaches the refresh indicator.
      await tester.drag(find.byType(ListView).first, const Offset(0, 1500));
      await settle(tester);
      await pullToRefresh(tester);
      await waitFor(tester, find.text('Nhận giờ mới'));
      expect(find.text('“Khung giờ này đã kín”'), findsOneWidget);
      await shot(tester, 't17-proposal');
      await tapText(tester, 'Nhận giờ mới');
      await waitFor(tester, find.text('Nhận giờ mới?'));
      await tapText(tester, 'Nhận giờ mới');
      await waitFor(
        tester,
        find.text('Đã nhận giờ mới. Thành viên sẽ được báo.'),
      );
      expect(find.text('Nhận giờ mới'), findsNothing);
      expect(find.textContaining('Sân đã xác nhận lúc'), findsOneWidget);
      await shot(tester, 't17-accepted');

      // Clean up: cancel the Flight.
      await hostMenu(tester, 'Hủy Flight');
      await tester.enterText(find.byType(TextField).last, 'Thử nghiệm T17');
      await tapText(tester, 'Hủy Flight');
      await waitFor(tester, find.text('Lý do: Thử nghiệm T17'));
    },
  );
}
