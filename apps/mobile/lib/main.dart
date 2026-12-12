import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:material_ui/material_ui.dart';

import 'app/app.dart';
import 'i18n/language.dart';
import 'i18n/strings.g.dart';
import 'push/push.dart';
import 'storage/key_value_store.dart';

Future<void> main() async {
  WidgetsFlutterBinding.ensureInitialized();
  // Đọc ngôn ngữ đã chọn trước màn đầu, để màn không đổi chữ ngay sau khi hiện.
  await loadSavedLanguage(const SecureKeyValueStore());
  final pushOn = await initPush();
  runApp(
    ProviderScope(
      overrides: [pushEnabledProvider.overrideWithValue(pushOn)],
      child: TranslationProvider(child: const FlyGolfApp()),
    ),
  );
}
