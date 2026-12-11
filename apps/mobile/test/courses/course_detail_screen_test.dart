import 'package:flutter/foundation.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:flygolf/courses/course_detail_screen.dart';
import 'package:flygolf/courses/create_flight_placeholder.dart';
import 'package:flygolf/i18n/strings.g.dart';
import 'package:flygolf/theme/theme.dart';
import 'package:flygolf/util/external_apps.dart';
import 'package:go_router/go_router.dart';
import 'package:material_ui/material_ui.dart';

import '../support/courses_fixture.dart';
import '../support/fake_adapter.dart';

Future<List<Uri>> pumpDetail(
  WidgetTester tester,
  (int, Object?) Function() course, {
  bool launchOk = true,
  AppLocale locale = AppLocale.vi,
}) async {
  LocaleSettings.setLocaleSync(locale);
  // Tall phone screen so most of the page fits without scrolling.
  tester.view.physicalSize = const Size(1200, 3000);
  tester.view.devicePixelRatio = 3;
  addTearDown(tester.view.reset);
  final launched = <Uri>[];
  final adapter = FakeAdapter((o) async {
    if (o.path == '/courses/${courseId(1)}') return course();
    return (404, {'code': 'NOT_FOUND', 'message': ''});
  });
  final router = GoRouter(
    initialLocation: '/explore/courses/${courseId(1)}',
    routes: [
      GoRoute(
        path: '/explore',
        builder: (_, _) => const Text('explore'),
        routes: [
          GoRoute(
            path: 'courses/:courseId',
            builder: (_, s) =>
                CourseDetailScreen(courseId: s.pathParameters['courseId']!),
            routes: [
              GoRoute(
                path: 'create-flight',
                builder: (_, s) => CreateFlightPlaceholder(
                  courseId: s.pathParameters['courseId']!,
                ),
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
        externalLauncherProvider.overrideWithValue((u) async {
          launched.add(u);
          return launchOk;
        }),
      ],
      child: TranslationProvider(
        child: MaterialApp.router(theme: buildTheme(), routerConfig: router),
      ),
    ),
  );
  await tester.pumpAndSettle();
  return launched;
}

Finder scrollable() => find
    .descendant(of: find.byType(ListView), matching: find.byType(Scrollable))
    .first;

Future<void> scrollTo(WidgetTester tester, Finder f) async {
  await tester.scrollUntilVisible(f, 200, scrollable: scrollable());
  await tester.pumpAndSettle();
}

Future<void> tapInList(WidgetTester tester, Finder f) async {
  await tester.scrollUntilVisible(f, 200, scrollable: scrollable());
  await tester.pumpAndSettle();
  await tester.tap(f);
  await tester.pumpAndSettle();
}

void main() {
  testWidgets(
    'UI-08: details show status, hours, intake note and the create button',
    (tester) async {
      await pumpDetail(tester, () => (200, courseDetail(1)));
      expect(find.text('Chi tiết sân'), findsOneWidget);
      expect(find.text('Sân Golf 1'), findsOneWidget);
      expect(find.text('Hoạt động'), findsOneWidget);
      expect(find.text('Đối tác đã xác minh'), findsOneWidget);
      expect(find.textContaining('Tình trạng cập nhật lúc'), findsOneWidget);
      expect(find.textContaining('· Đối tác sân'), findsWidgets);
      expect(find.text('Sân chưa có ảnh'), findsOneWidget);
      expect(find.text('T2–CN 05:30–18:00'), findsOneWidget);
      expect(find.text('024 3123 4567'), findsOneWidget);
      await scrollTo(
        tester,
        find.text('Sân xác nhận theo yêu cầu, không phải đặt chỗ ngay.'),
      );
      expect(
        find.text('T2–T6 06:00–14:00 · T7, CN 05:30–12:00'),
        findsOneWidget,
      );
      // Unverified note only for directory courses.
      expect(
        find.textContaining('Sân chưa có đối tác trên FlyGolf'),
        findsNothing,
      );
      expect(find.text('Tạo Flight ở sân này'), findsOneWidget);
    },
  );

  testWidgets(
    'UI-09: prices by audience; platform default labeled; team hidden',
    (tester) async {
      await pumpDetail(tester, () => (200, courseDetail(1)));
      await scrollTo(tester, find.textContaining('Không phải giá cam kết'));
      expect(find.text('Lẻ ghép flight'), findsOneWidget);
      expect(find.text('Nhóm đủ người'), findsOneWidget);
      expect(find.text('2.500.000 ₫/người'), findsOneWidget);
      expect(find.text('2–4 người, kể cả Host'), findsOneWidget);
      expect(find.text('Handicap dưới 36'), findsOneWidget);
      expect(find.text('Báo sân trước 24 giờ.'), findsOneWidget);
      expect(
        find.textContaining('· Đối tác sân · Không phải giá cam kết'),
        findsOneWidget,
      );

      await tester.tap(find.text('Nhóm đủ người'));
      await tester.pumpAndSettle();
      expect(find.text('2.300.000 ₫/người'), findsOneWidget);
      expect(find.text('4–4 người, kể cả Host'), findsOneWidget);
      expect(find.text('Không có'), findsNWidgets(2));
      expect(
        find.textContaining('· Mặc định của FlyGolf · Không phải giá cam kết'),
        findsOneWidget,
      );
      expect(find.textContaining('Đoàn'), findsNothing);
    },
  );

  testWidgets('UI-10: directory course with maintenance shows the notices', (
    tester,
  ) async {
    await pumpDetail(
      tester,
      () => (
        200,
        courseDetail(
          1,
          status: 'limited',
          verified: false,
          maintenance: [
            {
              'id': courseId(90),
              'title': 'Bảo trì sân B',
              'message': 'Chỉ mở sân A và C.',
              'startsAt': '2026-12-05T00:00:00+07:00',
              'endsAt': '2026-12-08T23:00:00+07:00',
            },
          ],
        ),
      ),
    );
    expect(find.text('Hoạt động giới hạn'), findsOneWidget);
    expect(find.text('Thông tin danh bạ'), findsOneWidget);
    expect(find.textContaining('· FlyGolf nhập'), findsOneWidget);
    expect(find.text('Bảo trì sân B · 05/12 – 08/12'), findsOneWidget);
    expect(find.text('Chỉ mở sân A và C.'), findsOneWidget);
    expect(
      find.textContaining('Sân chưa có đối tác trên FlyGolf'),
      findsOneWidget,
    );
  });

  testWidgets(
    'UI-11/UI-12: closed course disables create with a reason; open course opens the T11 placeholder',
    (tester) async {
      await pumpDetail(
        tester,
        () => (
          200,
          courseDetail(
            1,
            status: 'closed',
            statusNote: 'Đóng để cải tạo đến hết 31/12.',
          ),
        ),
      );
      expect(find.text('Sân tạm đóng cửa'), findsOneWidget);
      expect(find.text('Đóng để cải tạo đến hết 31/12.'), findsOneWidget);
      expect(
        find.text('Sân đang tạm đóng nên chưa tạo Flight được.'),
        findsOneWidget,
      );
      await tester.tap(find.text('Tạo Flight ở sân này'));
      await tester.pumpAndSettle();
      expect(find.text('Tạo Flight'), findsNothing);
    },
  );

  testWidgets('UI-12: create button opens the placeholder with the course', (
    tester,
  ) async {
    await pumpDetail(tester, () => (200, courseDetail(1)));
    await tester.tap(find.text('Tạo Flight ở sân này'));
    await tester.pumpAndSettle();
    expect(find.text('Tạo Flight'), findsOneWidget);
    expect(find.text('• Sân: Sân Golf 1'), findsOneWidget);
  });

  testWidgets(
    'UI-13/UI-14: directions and call open other apps; failure shows a message',
    (tester) async {
      debugDefaultTargetPlatformOverride = TargetPlatform.android;
      addTearDown(() => debugDefaultTargetPlatformOverride = null);
      final launched = await pumpDetail(
        tester,
        () => (200, courseDetail(1)),
        launchOk: false,
      );
      await scrollTo(tester, find.text('Chỉ đường'));
      await tester.tap(find.text('Chỉ đường'));
      await tester.pumpAndSettle();
      expect(launched.map((u) => u.scheme), ['geo', 'https']);
      expect(find.text('Không mở được ứng dụng bản đồ.'), findsOneWidget);

      launched.clear();
      await tester.tap(find.text('024 3123 4567'));
      await tester.pumpAndSettle();
      expect(launched.single.toString(), 'tel:02431234567');
      expect(find.text('Không mở được trình gọi điện.'), findsOneWidget);
      debugDefaultTargetPlatformOverride = null;
    },
  );

  testWidgets('UI-15: 404 shows "no longer listed" and goes back to Explore', (
    tester,
  ) async {
    await pumpDetail(
      tester,
      () => (404, {'code': 'NOT_FOUND', 'message': 'Không tìm thấy sân'}),
    );
    expect(find.text('Sân này không còn hiển thị'), findsOneWidget);
    expect(find.text('Tạo Flight ở sân này'), findsNothing);
    await tester.tap(find.text('Quay lại Khám phá'));
    await tester.pumpAndSettle();
    expect(find.text('explore'), findsOneWidget);
  });

  testWidgets(
    'UI-15: a course hidden while open shows "no longer listed" after pull to refresh',
    (tester) async {
      var hidden = false;
      await pumpDetail(
        tester,
        () => hidden
            ? (404, {'code': 'NOT_FOUND', 'message': 'Không tìm thấy sân.'})
            : (200, courseDetail(1)),
      );
      hidden = true;
      await tester.fling(scrollable(), const Offset(0, 400), 1000);
      await tester.pump();
      await tester.pump(const Duration(seconds: 1));
      await tester.pump(const Duration(seconds: 1));
      expect(find.text('Sân này không còn hiển thị'), findsOneWidget);
      expect(find.text('Tạo Flight ở sân này'), findsNothing);
    },
  );

  testWidgets('UI-16: network error shows retry', (tester) async {
    var fail = true;
    await pumpDetail(
      tester,
      () => fail
          ? (503, {'code': 'INTERNAL_ERROR', 'message': ''})
          : (200, courseDetail(1)),
    );
    expect(find.text('Không tải được thông tin sân'), findsOneWidget);
    fail = false;
    await tester.tap(find.text('Thử lại'));
    await tester.pumpAndSettle();
    expect(find.text('Sân Golf 1'), findsOneWidget);
  });

  testWidgets('UI-17: English details', (tester) async {
    await pumpDetail(
      tester,
      () => (200, courseDetail(1)),
      locale: AppLocale.en,
    );
    expect(find.text('Course details'), findsOneWidget);
    expect(find.text('Mon–Sun 05:30–18:00'), findsOneWidget);
    expect(find.text('Create a Flight here'), findsOneWidget);
    await scrollTo(tester, find.textContaining('Not a committed price'));
    expect(find.text('2,500,000 ₫/person'), findsOneWidget);
    LocaleSettings.setLocaleSync(AppLocale.vi);
  });

  testWidgets('UI-19: screen reader reads each block separately', (
    tester,
  ) async {
    final handle = tester.ensureSemantics();
    await pumpDetail(tester, () => (200, courseDetail(1)));
    expect(tester.getSemantics(find.text('18 hố')).label, '18 hố');
    expect(
      tester.getSemantics(find.text('T2–CN 05:30–18:00')).label,
      'T2–CN 05:30–18:00',
    );
    expect(
      tester.getSemantics(find.textContaining('Tình trạng cập nhật lúc')).label,
      startsWith('Tình trạng cập nhật lúc'),
    );
    handle.dispose();
  });
}
