// Course screens (T09) against the real local API with seed data (see pre-test.md), fixed OTP 123456:
//   fvm flutter test integration_test/courses_flow_test.dart -d <device> --dart-define=API_URL=...
// Optional: --dart-define=EXTERNAL=maps|tel ends the run by opening the maps app or the dialer.
// Lines `SHOT:<name>` in the output mark a 3 s pause for taking a screenshot from outside.
import 'package:dio/dio.dart';
import 'package:dio/io.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:flygolf/api/api_client.dart';
import 'package:flygolf/app/app.dart';
import 'package:flygolf/app/providers.dart';
import 'package:flygolf/courses/course_card.dart';
import 'package:flygolf/courses/courses.dart';
import 'package:flygolf/i18n/strings.g.dart';
import 'package:flygolf/storage/key_value_store.dart';
import 'package:integration_test/integration_test.dart';
import 'package:material_ui/material_ui.dart';

const external = String.fromEnvironment('EXTERNAL');
const phone = String.fromEnvironment('PHONE', defaultValue: '0900000001');

/// Real network, with a switch to simulate being offline.
class SwitchableAdapter implements HttpClientAdapter {
  final _inner = IOHttpClientAdapter();
  bool offline = false;

  @override
  Future<ResponseBody> fetch(
    RequestOptions options,
    Stream<List<int>>? requestStream,
    Future<void>? cancelFuture,
  ) {
    if (offline) {
      throw DioException.connectionError(
        requestOptions: options,
        reason: 'offline (test)',
      );
    }
    return _inner.fetch(options, requestStream?.cast(), cancelFuture);
  }

  @override
  void close({bool force = false}) => _inner.close(force: force);
}

Future<void> waitFor(WidgetTester tester, Finder f, {int seconds = 20}) async {
  for (var i = 0; i < seconds * 10; i++) {
    await tester.pump(const Duration(milliseconds: 100));
    if (f.evaluate().isNotEmpty) {
      await tester.pump(const Duration(milliseconds: 800));
      return;
    }
  }
  throw TestFailure('Không thấy $f sau $seconds giây');
}

Future<void> shot(WidgetTester tester, String name) async {
  // ignore: avoid_print
  print('SHOT:$name');
  for (var i = 0; i < 30; i++) {
    await tester.pump(const Duration(milliseconds: 100));
  }
}

Finder mainList() => find
    .descendant(of: find.byType(ListView), matching: find.byType(Scrollable))
    .first;

Future<void> scrollTo(WidgetTester tester, Finder f) async {
  await tester.scrollUntilVisible(f, 250, scrollable: mainList());
  await tester.pump(const Duration(milliseconds: 500));
}

Future<void> back(WidgetTester tester) async {
  await tester.tap(find.byType(BackButton));
  await tester.pump(const Duration(seconds: 1));
}

void main() {
  IntegrationTestWidgetsFlutterBinding.ensureInitialized();

  testWidgets('T09: Khám phá sân và chi tiết sân với API thật', (tester) async {
    LocaleSettings.setLocaleSync(AppLocale.vi);
    final adapter = SwitchableAdapter();
    final container = ProviderContainer(
      overrides: [
        keyValueStoreProvider.overrideWithValue(MemoryKeyValueStore()),
        apiClientProvider.overrideWith(
          (ref) => ApiClient(
            baseUrl: ref.watch(apiUrlProvider),
            store: ref.watch(tokenStoreProvider),
            adapter: adapter,
          ),
        ),
      ],
    );
    addTearDown(container.dispose);
    await tester.pumpWidget(
      UncontrolledProviderScope(
        container: container,
        child: TranslationProvider(child: const FlyGolfApp()),
      ),
    );

    // Sign in as a golfer that already has a profile.
    await waitFor(tester, find.text('Chào mừng đến FlyGolf'));
    await tester.enterText(find.byType(TextField).last, phone);
    await tester.pump();
    await tester.tap(find.text('Nhận mã OTP'));
    await waitFor(tester, find.text('Nhập mã xác nhận'));
    await tester.enterText(find.byType(TextField).last, '123456');

    // UI-01: published courses sorted by name, no draft course.
    await waitFor(tester, find.text('Sân Golf Bà Nà Hills'));
    expect(find.text('Khám phá sân'), findsOneWidget);
    final first = container.read(courseSearchProvider);
    expect(first.total, 23);
    expect(first.items.length, 20);
    final names = first.items.map((c) => c.name).toList();
    expect(names, [...names]..sort());
    expect(names.any((n) => n.contains('Vinpearl')), isFalse);

    // UI-02: card contents.
    expect(find.text('Hòa Vang · 18 hố'), findsOneWidget);
    expect(find.text('Tạm đóng'), findsOneWidget);
    expect(find.text('Hoạt động giới hạn'), findsOneWidget);
    expect(find.text('Thông tin danh bạ'), findsWidgets);
    expect(find.text('Đối tác đã xác minh'), findsWidgets);
    expect(find.text('Có lịch bảo trì trong 7 ngày tới'), findsWidgets);
    expect(
      find.textContaining('3.200.000 ₫', findRichText: true),
      findsOneWidget,
    );
    expect(find.textContaining('Cập nhật lúc 16:46, 08/12 ·'), findsWidgets);
    await shot(tester, 'ui01-explore');

    // UI-07: load more by scrolling, then pull to refresh.
    await tester.scrollUntilVisible(
      find.text('Sân Tập Golf Cầu Giấy'),
      400,
      scrollable: mainList(),
    );
    await tester.pump(const Duration(seconds: 1));
    final all = container.read(courseSearchProvider);
    expect(all.items.length, 23);
    expect(all.items.map((c) => c.id.value).toSet().length, 23);
    expect(all.hasMore, isFalse);
    expect(find.text('Chưa có giá tham khảo'), findsWidgets);
    await shot(tester, 'ui07-load-more');
    await tester.fling(mainList(), const Offset(0, 6000), 3000);
    await tester.pump(const Duration(seconds: 1));
    // Pull down from the top: a slow drag past the refresh threshold, then release.
    final gesture = await tester.startGesture(
      tester.getCenter(find.text('Sân Golf Bà Nà Hills')),
    );
    for (var i = 0; i < 20; i++) {
      await gesture.moveBy(const Offset(0, 20));
      await tester.pump(const Duration(milliseconds: 16));
    }
    await gesture.up();
    for (var i = 0; i < 40; i++) {
      await tester.pump(const Duration(milliseconds: 100));
    }
    expect(container.read(courseSearchProvider).items.length, 20);

    // UI-03: accent-insensitive search.
    await tester.enterText(find.byType(TextField).first, 'long bien');
    await waitFor(tester, find.text('Long Biên · 27 hố'));
    await tester.pump(const Duration(seconds: 1));
    expect(container.read(courseSearchProvider).items.length, 1);
    expect(find.byType(CourseCard), findsOneWidget);
    await shot(tester, 'ui03-search');
    await tester.tap(find.byTooltip('Xoá từ khoá'));
    await waitFor(tester, find.text('Sân Golf Bà Nà Hills'));

    // UI-04: area filter.
    await tester.tap(find.text('Gò Vấp'));
    await waitFor(tester, find.text('Gò Vấp · 36 hố'));
    await tester.pump(const Duration(seconds: 1));
    expect(find.byType(CourseCard), findsOneWidget);
    await tester.tap(find.text('Tất cả'));
    await waitFor(tester, find.text('Sân Golf Bà Nà Hills'));

    // UI-05: empty result with the area and keyword, "show all areas" clears both.
    await tester.tap(find.text('Long Biên'));
    await waitFor(tester, find.text('Long Biên · 27 hố'));
    await tester.enterText(find.byType(TextField).first, 'Tuần Châu');
    await waitFor(tester, find.text('Không tìm thấy sân phù hợp'));
    expect(
      find.text(
        'Không có sân nào tên "Tuần Châu" ở Long Biên. Thử bỏ lọc khu vực hoặc đổi từ khoá.',
      ),
      findsOneWidget,
    );
    await shot(tester, 'ui05-empty');
    await tester.tap(find.text('Xem tất cả khu vực'));
    await waitFor(tester, find.text('Sân Golf Bà Nà Hills'));
    final reset = container.read(courseSearchProvider);
    expect(reset.query, '');
    expect(reset.areaId, isNull);

    // UI-06: offline error, retry once back online.
    adapter.offline = true;
    await container.read(courseSearchProvider.notifier).refresh();
    await waitFor(tester, find.text('Không tải được danh sách sân'));
    expect(
      find.text('Không kết nối được. Kiểm tra mạng rồi thử lại.'),
      findsOneWidget,
    );
    await shot(tester, 'ui06-error');
    adapter.offline = false;
    await tester.tap(find.text('Thử lại'));
    await waitFor(tester, find.text('Sân Golf Bà Nà Hills'));

    // UI-12: closed course.
    await tester.tap(find.text('Sân Golf Bà Nà Hills'));
    await waitFor(tester, find.text('Sân tạm đóng cửa'));
    expect(find.text('Chi tiết sân'), findsOneWidget);
    expect(find.text('Flight'), findsWidgets); // tab bar still shown
    expect(
      find.text('Sân đang tạm đóng nên chưa tạo Flight được.'),
      findsOneWidget,
    );
    expect(
      find.textContaining(
        'Tình trạng cập nhật lúc 16:46, 08/12 · FlyGolf nhập',
      ),
      findsOneWidget,
    );
    expect(
      find.textContaining('Tạm đóng do mưa bão · Từ 08/12'),
      findsOneWidget,
    );
    expect(
      find.textContaining('Sân chưa có đối tác trên FlyGolf'),
      findsOneWidget,
    );
    expect(find.text('Chưa có giờ hoạt động'), findsOneWidget);
    await shot(tester, 'ui12-closed');
    await tester.tap(find.text('Tạo Flight ở sân này'));
    await tester.pump(const Duration(seconds: 1));
    expect(find.text('Tạo Flight'), findsNothing);
    await back(tester);

    // UI-08/UI-09/UI-10: course details with prices by audience.
    await waitFor(tester, find.text('Sân Golf Bà Nà Hills'));
    await tester.scrollUntilVisible(
      find.text('Sân Mẫu FlyGolf'),
      300,
      scrollable: mainList(),
    );
    await tester.pump(const Duration(milliseconds: 500));
    await tester.tap(find.text('Sân Mẫu FlyGolf'));
    await waitFor(tester, find.text('1 Đường Mẫu, Quận 9, TP. Hồ Chí Minh'));
    expect(find.text('1 Đường Mẫu, Quận 9, TP. Hồ Chí Minh'), findsOneWidget);
    expect(find.text('18 hố'), findsOneWidget);
    expect(find.text('T2–CN 05:30–18:30'), findsOneWidget);
    expect(find.text('02838990001'), findsOneWidget);
    expect(
      find.textContaining(
        'Tình trạng cập nhật lúc 16:46, 08/12 · Thông tin danh bạ',
      ),
      findsOneWidget,
    );
    await shot(tester, 'ui09-detail-top');
    await scrollTo(tester, find.textContaining('Không phải giá cam kết'));
    expect(find.text('T2–T6 08:00–17:00'), findsOneWidget);
    expect(
      find.text('Sân xác nhận theo yêu cầu, không phải đặt chỗ ngay.'),
      findsOneWidget,
    );
    expect(find.text('2.200.000 ₫/người'), findsOneWidget);
    expect(find.text('2–4 người, kể cả Host'), findsOneWidget);
    expect(find.text('Handicap <= 36'), findsOneWidget);
    expect(find.text('Hủy trước 12 giờ'), findsOneWidget);
    expect(
      find.text(
        'Cập nhật lúc 16:46, 08/12 · Đối tác sân · Không phải giá cam kết',
      ),
      findsOneWidget,
    );
    await shot(tester, 'ui10-single-join');
    await tester.tap(find.text('Nhóm đủ người'));
    await tester.pump(const Duration(milliseconds: 500));
    expect(find.text('2.000.000 ₫/người'), findsOneWidget);
    expect(find.text('3–4 người, kể cả Host'), findsOneWidget);
    expect(find.text('Hủy trước 24 giờ'), findsOneWidget);
    expect(find.textContaining('Đoàn'), findsNothing);
    expect(find.textContaining('Thanh toán'), findsNothing);
    expect(find.textContaining('Đặt cọc'), findsNothing);
    await shot(tester, 'ui10-full-group');

    // UI-13: create Flight opens the T11 placeholder.
    await tester.tap(find.text('Tạo Flight ở sân này'));
    await waitFor(tester, find.text('• Sân: Sân Mẫu FlyGolf'));
    await shot(tester, 'ui13-create-placeholder');
    await back(tester);
    await waitFor(tester, find.text('Tạo Flight ở sân này'));
    await back(tester);

    // UI-11: platform defaults only, verified partner.
    await tester.scrollUntilVisible(
      find.text('Sân Tập Golf Cầu Giấy'),
      400,
      scrollable: mainList(),
    );
    await tester.pump(const Duration(seconds: 1));
    await tester.tap(find.text('Sân Tập Golf Cầu Giấy'));
    await waitFor(tester, find.text('9 hố'));
    await scrollTo(tester, find.textContaining('Không phải giá cam kết'));
    expect(find.text('Chưa có giá tham khảo'), findsOneWidget);
    expect(find.text('Không có'), findsNWidgets(2));
    expect(
      find.textContaining('· Mặc định của FlyGolf · Không phải giá cam kết'),
      findsOneWidget,
    );
    await shot(tester, 'ui11-platform-default');
    await back(tester);

    // UI-16: a course hidden while it is open; pull to refresh shows "no longer listed".
    // The `hook-` marker makes the screenshot watcher set this course to draft in the DB.
    await tester.tap(find.text('Sân Thử Trang 18'));
    await waitFor(tester, find.text('Địa chỉ thử 18'));
    await shot(tester, 'hook-hide-course');
    final pull = await tester.startGesture(
      tester.getCenter(find.text('Sân Thử Trang 18')),
    );
    for (var i = 0; i < 20; i++) {
      await pull.moveBy(const Offset(0, 20));
      await tester.pump(const Duration(milliseconds: 16));
    }
    await pull.up();
    await waitFor(tester, find.text('Sân này không còn hiển thị'));
    expect(find.text('Tạo Flight ở sân này'), findsNothing);
    await shot(tester, 'ui16-not-found');
    await tester.tap(find.text('Quay lại Khám phá'));
    await waitFor(tester, find.text('Khám phá sân'));
    await container.read(courseSearchProvider.notifier).refresh();
    await tester.pump(const Duration(seconds: 1));
    expect(container.read(courseSearchProvider).total, 22);

    // UI-17: English.
    LocaleSettings.setLocaleSync(AppLocale.en);
    await tester.pump(const Duration(seconds: 1));
    await tester.fling(mainList(), const Offset(0, 6000), 3000);
    await tester.pump(const Duration(seconds: 1));
    expect(find.text('Explore courses'), findsOneWidget);
    expect(find.text('Temporarily closed'), findsOneWidget);
    expect(find.text('Limited'), findsOneWidget);
    expect(find.text('Verified partner'), findsWidgets);
    expect(
      find.textContaining('3,200,000 ₫', findRichText: true),
      findsOneWidget,
    );
    expect(find.textContaining('· Entered by FlyGolf'), findsWidgets);
    await shot(tester, 'ui17-explore-en');
    await tester.scrollUntilVisible(
      find.text('Sân Mẫu FlyGolf'),
      300,
      scrollable: mainList(),
    );
    await tester.pump(const Duration(milliseconds: 500));
    await tester.tap(find.text('Sân Mẫu FlyGolf'));
    await waitFor(tester, find.text('Course details'));
    expect(find.text('Mon–Sun 05:30–18:30'), findsOneWidget);
    await scrollTo(tester, find.textContaining('Not a committed price'));
    expect(find.text('2,200,000 ₫/person'), findsOneWidget);
    expect(find.text('Join a flight'), findsOneWidget);
    await shot(tester, 'ui17-detail-en');
    await back(tester);
    LocaleSettings.setLocaleSync(AppLocale.vi);
    await tester.pump(const Duration(seconds: 1));

    // UI-18: largest text. Overflow would fail the test with a FlutterError.
    tester.platformDispatcher.textScaleFactorTestValue = 2.0;
    await tester.pump(const Duration(seconds: 1));
    await tester.fling(mainList(), const Offset(0, 6000), 3000);
    await tester.pump(const Duration(seconds: 1));
    await shot(tester, 'ui18-explore-large');
    await tester.scrollUntilVisible(
      find.text('Sân Golf Long Biên'),
      300,
      scrollable: mainList(),
    );
    await tester.pump(const Duration(milliseconds: 500));
    await tester.tap(find.text('Sân Golf Long Biên'));
    await waitFor(tester, find.text('Chi tiết sân'));
    await shot(tester, 'ui18-detail-large');
    await scrollTo(tester, find.textContaining('Không phải giá cam kết'));
    await shot(tester, 'ui18-detail-large-prices');
    tester.platformDispatcher.clearTextScaleFactorTestValue();
    await tester.pump(const Duration(seconds: 1));

    // UI-14 / UI-15: other apps take over; the app goes to the background.
    if (external.isNotEmpty) {
      await back(tester);
      await tester.fling(mainList(), const Offset(0, 6000), 3000);
      await tester.pump(const Duration(seconds: 1));
      await tester.scrollUntilVisible(
        find.text('Sân Mẫu FlyGolf'),
        300,
        scrollable: mainList(),
      );
      await tester.pump(const Duration(milliseconds: 500));
      await tester.tap(find.text('Sân Mẫu FlyGolf'));
      await waitFor(tester, find.text('02838990001'));
      await tester.tap(
        find.text(external == 'maps' ? 'Chỉ đường' : '02838990001'),
      );
      var left = false;
      for (var i = 0; i < 50 && !left; i++) {
        await Future<void>.delayed(const Duration(milliseconds: 100));
        final s = tester.binding.lifecycleState;
        left =
            s == AppLifecycleState.inactive ||
            s == AppLifecycleState.paused ||
            s == AppLifecycleState.hidden;
      }
      // ignore: avoid_print
      print(
        'SHOT:ui-external-$external lifecycle=${tester.binding.lifecycleState}',
      );
      await Future<void>.delayed(const Duration(seconds: 4));
      expect(left, isTrue, reason: 'App did not go to the background');
    }
  });
}
