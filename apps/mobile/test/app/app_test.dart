import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:flygolf/app/app.dart';
import 'package:flygolf/app/providers.dart';
import 'package:flygolf/i18n/strings.g.dart';
import 'package:flygolf/storage/key_value_store.dart';
import 'package:material_ui/material_ui.dart';

void main() {
  testWidgets(
    'mở app chưa có token thì vào màn đăng nhập, đổi ngôn ngữ thì chữ đổi',
    (tester) async {
      LocaleSettings.setLocaleSync(AppLocale.vi);
      await tester.pumpWidget(
        ProviderScope(
          overrides: [
            keyValueStoreProvider.overrideWithValue(MemoryKeyValueStore()),
          ],
          child: TranslationProvider(child: const FlyGolfApp()),
        ),
      );
      await tester.pumpAndSettle();
      expect(find.text('Chào mừng đến FlyGolf'), findsOneWidget);
      expect(find.text('Nhận mã OTP'), findsOneWidget);
      // Flutter's own text (paste menu, back button, accessibility labels) follows the app language.
      MaterialLocalizations material() =>
          MaterialLocalizations.of(tester.element(find.byType(Scaffold).first));
      expect(
        Localizations.localeOf(tester.element(find.byType(Scaffold).first))
            .languageCode,
        'vi',
      );
      final viPaste = material().pasteButtonLabel;

      LocaleSettings.setLocaleSync(AppLocale.en);
      await tester.pumpAndSettle();
      expect(find.text('Chào mừng đến FlyGolf'), findsNothing);
      expect(find.text('Welcome to FlyGolf'), findsOneWidget);
      expect(
        Localizations.localeOf(tester.element(find.byType(Scaffold).first))
            .languageCode,
        'en',
      );
      expect(material().pasteButtonLabel, 'Paste');
      expect(viPaste, isNot('Paste'));
      LocaleSettings.setLocaleSync(AppLocale.vi);
    },
  );
}
