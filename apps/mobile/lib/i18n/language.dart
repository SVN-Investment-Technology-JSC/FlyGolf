import '../storage/key_value_store.dart';
import 'strings.g.dart';

/// The language the user picked, stored in the same store as the tokens (0005).
const languageKey = 'fg.language';

/// Not picked yet or an invalid value: use Vietnamese, not the device language.
AppLocale resolveLanguage(String? saved) => switch (saved) {
  'en' => AppLocale.en,
  _ => AppLocale.vi,
};

/// Call once at app start, before the first screen. On read errors, keep Vietnamese.
Future<void> loadSavedLanguage(KeyValueStore store) async {
  String? saved;
  try {
    saved = await store.read(languageKey);
  } catch (_) {
    // Could not read: use the default.
  }
  LocaleSettings.setLocaleSync(resolveLanguage(saved));
}

/// Changes the language: every screen updates at once, then it is saved.
Future<void> setLanguage(KeyValueStore store, AppLocale locale) async {
  LocaleSettings.setLocaleSync(locale);
  await store.write(languageKey, locale.languageCode);
}
