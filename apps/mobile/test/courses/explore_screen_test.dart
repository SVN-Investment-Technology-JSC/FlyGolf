import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:flygolf/courses/explore_screen.dart';
import 'package:flygolf/i18n/strings.g.dart';
import 'package:flygolf/theme/theme.dart';
import 'package:go_router/go_router.dart';
import 'package:material_ui/material_ui.dart';

import '../support/courses_fixture.dart';
import '../support/fake_adapter.dart';

typedef CourseHandler = (int, Object?) Function(Map<String, dynamic> query);

Future<FakeAdapter> pumpExplore(
  WidgetTester tester,
  CourseHandler courses, {
  AppLocale locale = AppLocale.vi,
}) async {
  LocaleSettings.setLocaleSync(locale);
  final adapter = FakeAdapter((o) async {
    return switch (o.path) {
      '/areas' => (
        200,
        {
          'items': [areaLongBien, areaGoVap],
        },
      ),
      '/courses' => courses(o.queryParameters),
      _ => (404, {'code': 'NOT_FOUND', 'message': ''}),
    };
  });
  final router = GoRouter(
    initialLocation: '/explore',
    routes: [
      GoRoute(
        path: '/explore',
        builder: (_, _) => const ExploreScreen(),
        routes: [
          GoRoute(
            path: 'courses/:id',
            builder: (_, s) => Text('detail ${s.pathParameters['id']}'),
          ),
        ],
      ),
    ],
  );
  await tester.pumpWidget(
    ProviderScope(
      overrides: await apiOverrides(adapter),
      child: TranslationProvider(
        child: MaterialApp.router(theme: buildTheme(), routerConfig: router),
      ),
    ),
  );
  await tester.pumpAndSettle();
  return adapter;
}

void main() {
  testWidgets(
    'UI-01: course cards show status, verification, price and "updated at"',
    (tester) async {
      await pumpExplore(
        tester,
        (_) => (
          200,
          page([
            courseSummary(1, name: 'Sân golf Long Biên'),
            courseSummary(
              2,
              name: 'Sân golf Văn Lang',
              status: 'closed',
              verified: false,
              price: null,
            ),
            courseSummary(
              3,
              name: 'Sân golf Sky Lake',
              status: 'limited',
              maintenance: true,
              priceSource: 'admin',
            ),
          ]),
        ),
      );
      expect(find.text('Khám phá sân'), findsOneWidget);
      expect(find.text('Sân golf Long Biên'), findsOneWidget);
      expect(find.text('Long Biên · 18 hố'), findsNWidgets(3));
      expect(find.text('Hoạt động'), findsOneWidget);
      expect(find.text('Tạm đóng'), findsOneWidget);
      expect(find.text('Hoạt động giới hạn'), findsOneWidget);
      expect(find.text('Đối tác đã xác minh'), findsNWidgets(2));
      expect(find.text('Thông tin danh bạ'), findsOneWidget);
      expect(find.text('Có lịch bảo trì trong 7 ngày tới'), findsOneWidget);
      expect(
        find.textContaining('2.500.000 ₫', findRichText: true),
        findsNWidgets(2),
      );
      expect(find.text('Chưa có giá tham khảo'), findsOneWidget);
      expect(find.textContaining('· Đối tác sân'), findsOneWidget);
      expect(find.textContaining('· FlyGolf nhập'), findsOneWidget);
      expect(find.textContaining('Tình trạng cập nhật lúc'), findsOneWidget);
      // Area chips.
      expect(find.text('Tất cả'), findsOneWidget);
      expect(find.text('Gò Vấp'), findsOneWidget);
    },
  );

  testWidgets(
    'UI-02/UI-04: search with an area and no result shows the empty state',
    (tester) async {
      final a = await pumpExplore(
        tester,
        (q) =>
            q['q'] == null ? (200, page([courseSummary(1)])) : (200, page([])),
      );
      await tester.tap(find.text('Long Biên').first);
      await tester.pumpAndSettle();
      await tester.enterText(find.byType(TextField), 'Tuần Châu');
      await tester.pump(const Duration(milliseconds: 350));
      await tester.pumpAndSettle();
      expect(find.text('Không tìm thấy sân phù hợp'), findsOneWidget);
      expect(
        find.text(
          'Không có sân nào tên "Tuần Châu" ở Long Biên. Thử bỏ lọc khu vực hoặc đổi từ khoá.',
        ),
        findsOneWidget,
      );
      final last = a.requests.last.queryParameters;
      expect(last['q'], 'Tuần Châu');
      expect(last['areaId'], areaLongBien['id']);

      await tester.tap(find.text('Xem tất cả khu vực'));
      await tester.pumpAndSettle();
      expect(find.text('Sân Golf 1'), findsOneWidget);
      final reset = a.requests.last.queryParameters;
      expect(reset.containsKey('q'), isFalse);
      expect(reset.containsKey('areaId'), isFalse);
    },
  );

  testWidgets('UI-05: load error shows retry, retry loads the list', (
    tester,
  ) async {
    var fail = true;
    await pumpExplore(
      tester,
      (_) => fail
          ? (503, {'code': 'INTERNAL_ERROR', 'message': ''})
          : (200, page([courseSummary(1)])),
    );
    expect(find.text('Không tải được danh sách sân'), findsOneWidget);
    fail = false;
    await tester.tap(find.text('Thử lại'));
    await tester.pumpAndSettle();
    expect(find.text('Sân Golf 1'), findsOneWidget);
  });

  testWidgets('UI-06: scrolling to the end loads the next page', (
    tester,
  ) async {
    final a = await pumpExplore(tester, (q) {
      final p = q['page'] as int;
      final n = p == 1 ? 20 : 3;
      return (
        200,
        page(
          [for (var i = 0; i < n; i++) courseSummary(p * 100 + i)],
          total: 23,
          p: p,
        ),
      );
    });
    await tester.scrollUntilVisible(
      find.text('Sân Golf 202'),
      500,
      scrollable: find.descendant(
        of: find.byType(ListView),
        matching: find.byType(Scrollable),
      ),
    );
    await tester.pumpAndSettle();
    expect(find.text('Sân Golf 202'), findsOneWidget);
    expect(
      a.requests
          .where((r) => r.path == '/courses')
          .map((r) => r.queryParameters['page']),
      [1, 2],
    );
  });

  testWidgets('UI-07: tapping a card opens the course details', (tester) async {
    await pumpExplore(tester, (_) => (200, page([courseSummary(7)])));
    await tester.tap(find.text('Sân Golf 7'));
    await tester.pumpAndSettle();
    expect(find.text('detail ${courseId(7)}'), findsOneWidget);
  });

  testWidgets('UI-17: English shows English labels and price format', (
    tester,
  ) async {
    await pumpExplore(
      tester,
      (_) => (200, page([courseSummary(1)])),
      locale: AppLocale.en,
    );
    expect(find.text('Explore courses'), findsOneWidget);
    expect(find.text('Open'), findsOneWidget);
    expect(find.text('Verified partner'), findsOneWidget);
    expect(
      find.textContaining('2,500,000 ₫', findRichText: true),
      findsOneWidget,
    );
    expect(find.textContaining('· Course partner'), findsOneWidget);
    LocaleSettings.setLocaleSync(AppLocale.vi);
  });
}
