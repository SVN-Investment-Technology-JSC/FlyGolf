import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:material_ui/material_ui.dart';

import 'app/app.dart';
import 'i18n/language.dart';
import 'i18n/strings.g.dart';
import 'storage/key_value_store.dart';

Future<void> main() async {
  WidgetsFlutterBinding.ensureInitialized();
  // Read the chosen language before the first screen, so the screen text does not change right after it appears.
  await loadSavedLanguage(const SecureKeyValueStore());
  runApp(ProviderScope(child: TranslationProvider(child: const FlyGolfApp())));
}
