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
}
