import 'package:flutter_test/flutter_test.dart';
import 'package:flygolf/components/ui/ui.dart';
import 'package:material_ui/material_ui.dart';

void main() {
  testWidgets('chip trong Wrap co theo chữ, nhiều chip nằm cùng hàng', (
    tester,
  ) async {
    tester.view.physicalSize = const Size(400, 800);
    tester.view.devicePixelRatio = 1;
    addTearDown(tester.view.reset);

    await tester.pumpWidget(
      const MaterialApp(
        home: Scaffold(
          body: Wrap(
            spacing: 8,
            children: [
              AppChip(label: 'Quận 9'),
              AppChip(label: 'Gò Vấp'),
            ],
          ),
        ),
      ),
    );

    final a = tester.getRect(find.byType(AppChip).first);
    final b = tester.getRect(find.byType(AppChip).last);
    expect(a.width, lessThan(200));
    expect(b.top, a.top);
    expect(b.left, greaterThan(a.right));
  });

  testWidgets(
    'T18 MT-02: chip wrap xuống dòng ở chữ lớn, chip thường vẫn một dòng',
    (tester) async {
      tester.view.physicalSize = const Size(400, 800);
      tester.view.devicePixelRatio = 1;
      addTearDown(tester.view.reset);
      const label = 'Hẹn rồi không đến, không báo trước';

      await tester.pumpWidget(
        MaterialApp(
          home: MediaQuery(
            data: const MediaQueryData(textScaler: TextScaler.linear(3)),
            child: Scaffold(
              body: Wrap(
                children: [
                  AppChip(
                    key: const ValueKey('wrap'),
                    label: label,
                    wrap: true,
                  ),
                  AppChip(key: const ValueKey('cut'), label: label),
                ],
              ),
            ),
          ),
        ),
      );

      Text text(String k) => tester.widget<Text>(
        find.descendant(
          of: find.byKey(ValueKey(k)),
          matching: find.byType(Text),
        ),
      );
      expect(text('wrap').maxLines, isNull);
      expect(text('wrap').overflow, isNull);
      expect(text('cut').maxLines, 1);
      final wrapped = tester.getSize(find.byKey(const ValueKey('wrap')));
      final cut = tester.getSize(find.byKey(const ValueKey('cut')));
      expect(wrapped.width, lessThanOrEqualTo(400));
      expect(wrapped.height, greaterThan(cut.height * 1.5));
      expect(tester.takeException(), isNull);
    },
  );
}
