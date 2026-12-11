import 'package:flutter_test/flutter_test.dart';
import 'package:flygolf/components/form_scaffold.dart';
import 'package:flygolf/components/screen_state.dart';
import 'package:flygolf/components/ui/ui.dart';
import 'package:flygolf/i18n/strings.g.dart';
import 'package:material_ui/material_ui.dart';

class _Form extends StatefulWidget {
  const _Form();

  @override
  State<_Form> createState() => _FormState();
}

class _FormState extends State<_Form> {
  String? error;

  @override
  Widget build(BuildContext context) => FormScaffold(
    fields: [
      for (var i = 0; i < 4; i++) const SizedBox(height: 120, child: Text('x')),
      const TextField(),
      InlineError(message: error),
    ],
    bottom: [
      AppButton(
        title: 'Gửi',
        fullWidth: true,
        onPressed: () => setState(() => error = 'Không kết nối được'),
      ),
    ],
  );
}

void main() {
  testWidgets('lỗi mới hiện thì tự cuộn ra khỏi vùng bàn phím che', (
    tester,
  ) async {
    // Small screen with the keyboard covering the bottom half: the error under the input is out of view.
    tester.view.physicalSize = const Size(400, 900);
    tester.view.devicePixelRatio = 1;
    tester.view.viewInsets = const FakeViewPadding(bottom: 450);
    addTearDown(tester.view.reset);

    await tester.pumpWidget(
      TranslationProvider(child: const MaterialApp(home: _Form())),
    );
    await tester.tap(find.text('Gửi'));
    await tester.pumpAndSettle();

    final error = tester.getRect(find.text('Không kết nối được'));
    final button = tester.getRect(find.text('Gửi'));
    expect(error.bottom, lessThanOrEqualTo(button.top));
    expect(error.top, greaterThanOrEqualTo(0));
  });
}
