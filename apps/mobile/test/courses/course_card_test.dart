import 'package:flutter_test/flutter_test.dart';
import 'package:flygolf/api/generated/courses/models/course_summary.dart';
import 'package:flygolf/courses/course_card.dart';
import 'package:flygolf/i18n/strings.g.dart';
import 'package:flygolf/theme/theme.dart';
import 'package:material_ui/material_ui.dart';

import '../support/courses_fixture.dart';

Future<void> pumpCard(WidgetTester tester, Map<String, Object?> json) async {
  LocaleSettings.setLocaleSync(AppLocale.vi);
  await tester.pumpWidget(
    TranslationProvider(
      child: MaterialApp(
        theme: buildTheme(),
        home: Scaffold(
          body: CourseCard(course: CourseSummary.fromJson(json), onTap: () {}),
        ),
      ),
    ),
  );
}

void main() {
  testWidgets('verified course with a price', (tester) async {
    final handle = tester.ensureSemantics();
    await pumpCard(tester, courseSummary(1, name: 'Sân golf Long Biên'));
    expect(find.text('Hoạt động'), findsOneWidget);
    expect(find.text('Đối tác đã xác minh'), findsOneWidget);
    expect(find.text('Có lịch bảo trì trong 7 ngày tới'), findsNothing);
    expect(
      find.textContaining(
        'Giá tham khảo từ 2.500.000 ₫/người',
        findRichText: true,
      ),
      findsOneWidget,
    );
    expect(find.textContaining('Cập nhật lúc '), findsOneWidget);
    expect(find.textContaining('· Đối tác sân'), findsOneWidget);
    // The whole card is one button for screen readers.
    final node = tester.getSemantics(find.byType(CourseCard));
    expect(node.label, contains('Sân golf Long Biên'));
    expect(node.label, contains('Trạng thái: Hoạt động'));
    expect(node.label, contains('Đối tác đã xác minh'));
    expect(node.label, contains('Cập nhật lúc'));
    expect(node.flagsCollection.isButton, isTrue);
    handle.dispose();
  });

  testWidgets('directory course with maintenance', (tester) async {
    await pumpCard(
      tester,
      courseSummary(
        2,
        status: 'limited',
        verified: false,
        maintenance: true,
        priceSource: 'admin',
      ),
    );
    expect(find.text('Hoạt động giới hạn'), findsOneWidget);
    expect(find.text('Thông tin danh bạ'), findsOneWidget);
    expect(find.text('Có lịch bảo trì trong 7 ngày tới'), findsOneWidget);
    expect(find.textContaining('· FlyGolf nhập'), findsOneWidget);
  });

  testWidgets('closed course without a price shows the status time', (
    tester,
  ) async {
    await pumpCard(
      tester,
      courseSummary(3, status: 'closed', verified: false, price: null),
    );
    expect(find.text('Tạm đóng'), findsOneWidget);
    expect(find.text('Chưa có giá tham khảo'), findsOneWidget);
    expect(find.textContaining('Tình trạng cập nhật lúc '), findsOneWidget);
    expect(find.textContaining('Cập nhật lúc '), findsNothing);
  });
}
