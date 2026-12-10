import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:flygolf/app/app.dart';
import 'package:flygolf/app/providers.dart';
import 'package:flygolf/i18n/strings.g.dart';
import 'package:flygolf/storage/key_value_store.dart';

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

      LocaleSettings.setLocaleSync(AppLocale.en);
      await tester.pumpAndSettle();
      expect(find.text('Chào mừng đến FlyGolf'), findsNothing);
      LocaleSettings.setLocaleSync(AppLocale.vi);
    },
  );
}
