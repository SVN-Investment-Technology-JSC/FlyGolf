import 'dart:async';

import 'package:flutter_test/flutter_test.dart';
import 'package:flygolf/components/ui/button.dart';
import 'package:flygolf/i18n/strings.g.dart';
import 'package:flygolf/theme/theme.dart';
import 'package:material_ui/material_ui.dart';

Widget host(Widget child) => TranslationProvider(
  child: MaterialApp(
    theme: buildTheme(),
    home: Scaffold(body: Center(child: child)),
  ),
);

void main() {
  testWidgets(
    'bấm hai lần liên tiếp chỉ gửi một lần, hiện chữ đang xử lý (BE-18)',
    (tester) async {
      LocaleSettings.setLocaleSync(AppLocale.vi);
      var calls = 0;
      final done = Completer<void>();
      await tester.pumpWidget(
        host(
          AppButton(
            title: 'Gửi mã',
            onPressed: () {
              calls++;
              return done.future;
            },
          ),
        ),
      );

      await tester.tap(find.text('Gửi mã'));
      await tester.pump();
      expect(find.text('Đang xử lý…'), findsOneWidget);
      await tester.tap(find.text('Đang xử lý…'));
      await tester.pump();
      expect(calls, 1);

      done.complete();
      await tester.pumpAndSettle();
      expect(find.text('Gửi mã'), findsOneWidget);
      await tester.tap(find.text('Gửi mã'));
      expect(calls, 2);
    },
  );

  testWidgets('nút tắt không gọi hàm', (tester) async {
    var calls = 0;
    await tester.pumpWidget(
      host(AppButton(title: 'Xong', disabled: true, onPressed: () => calls++)),
    );
    await tester.tap(find.text('Xong'));
    expect(calls, 0);
  });

  testWidgets('nút chính cao 52 (tầm ngón cái)', (tester) async {
    await tester.pumpWidget(host(AppButton(title: 'Xong', onPressed: () {})));
    final box = tester.getSize(find.byType(AnimatedContainer));
    expect(box.height, AppSize.buttonHeight);
  });
}
