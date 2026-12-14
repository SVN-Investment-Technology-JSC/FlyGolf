// Runs against the real local API (see pre-test.md), fixed OTP 123456:
//   fvm flutter test integration_test -d <device> --dart-define=API_URL=...
import 'dart:math';

import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:flygolf/app/app.dart';
import 'package:flygolf/app/providers.dart';
import 'package:flygolf/components/ui/ui.dart';
import 'package:flygolf/i18n/strings.g.dart';
import 'package:flygolf/storage/key_value_store.dart';
import 'package:integration_test/integration_test.dart';
import 'package:material_ui/material_ui.dart';

Future<void> waitFor(WidgetTester tester, Finder f, {int seconds = 20}) async {
  for (var i = 0; i < seconds * 10; i++) {
    await tester.pump(const Duration(milliseconds: 100));
    if (f.evaluate().isNotEmpty) {
      // Wait for the screen transition to finish before tapping.
      await tester.pump(const Duration(milliseconds: 800));
      return;
    }
  }
  throw TestFailure('Không thấy $f sau $seconds giây');
}

void main() {
  IntegrationTestWidgetsFlutterBinding.ensureInitialized();

  testWidgets(
    'người mới: đăng nhập, tạo tài khoản, hồ sơ, 5 tab, đổi ngôn ngữ, đăng xuất',
    (tester) async {
      LocaleSettings.setLocaleSync(AppLocale.vi);
      final phone = '09${Random().nextInt(90000000) + 10000000}';
      await tester.pumpWidget(
        ProviderScope(
          overrides: [
            keyValueStoreProvider.overrideWithValue(MemoryKeyValueStore()),
          ],
          child: TranslationProvider(child: const FlyGolfApp()),
        ),
      );

      // Sign in (UI-01).
      await waitFor(tester, find.text('Chào mừng đến FlyGolf'));
      await tester.enterText(find.byType(TextField).last, phone);
      await tester.pump();
      await tester.tap(find.text('Nhận mã OTP'));

      // OTP (UI-02): a new number goes to the create account screen.
      await waitFor(tester, find.text('Nhập mã xác nhận'));
      await tester.enterText(find.byType(TextField).last, '123456');
      await waitFor(tester, find.text('Tạo tài khoản'));

      // Create account (UI-03): the button stays disabled until the name and both consent boxes are filled.
      await tester.enterText(find.byType(TextField).last, 'Nguyễn Văn Thử');
      await tester.pump();
      await tester.tap(find.text('Tôi đồng ý Điều khoản sử dụng'));
      await tester.tap(find.text('Tôi đồng ý Chính sách riêng tư'));
      await tester.pump();
      await tester.tap(find.widgetWithText(AppButton, 'Tạo tài khoản'));

      // First-time profile (UI-04).
      await waitFor(tester, find.text('Hoàn thiện hồ sơ'));
      final chips = find.byType(AppChip);
      if (chips.evaluate().isNotEmpty) {
        await tester.ensureVisible(chips.first);
        await tester.tap(chips.first);
      }
      final handicap = find.byType(TextField);
      await tester.scrollUntilVisible(
        handicap,
        200,
        scrollable: find.byType(Scrollable).first,
      );
      await tester.enterText(handicap, '18.5');
      await tester.pump();
      await tester.tap(find.text('Hoàn tất'));

      // 5 tab (UI-05).
      await waitFor(tester, find.text('Khám phá sân'));
      for (final tab in ['Flight', 'Chuyến', 'Thông báo', 'Hồ sơ']) {
        expect(find.text(tab), findsWidgets);
      }
      await tester.tap(find.text('Hồ sơ').last);
      await waitFor(tester, find.text('Nguyễn Văn Thử'));
      expect(find.text('Handicap tự khai: 18.5'), findsOneWidget);

      // Change language (UI-06).
      await tester.tap(find.text('English'));
      await tester.pumpAndSettle();
      expect(find.text('Profile'), findsWidgets);
      await tester.tap(find.text('Tiếng Việt'));
      await tester.pumpAndSettle();

      // Sign out (UI-07).
      final signOut = find.widgetWithText(AppButton, 'Đăng xuất');
      await tester.ensureVisible(signOut);
      await tester.tap(signOut);
      await waitFor(tester, find.text('Chào mừng đến FlyGolf'));
    },
  );
}
