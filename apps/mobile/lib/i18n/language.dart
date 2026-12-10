import '../storage/key_value_store.dart';
import 'strings.g.dart';

/// Ngôn ngữ người dùng chọn, lưu cùng kho với token (0005).
const languageKey = 'fg.language';

/// Chưa chọn hoặc giá trị hỏng thì dùng tiếng Việt, không theo ngôn ngữ máy.
AppLocale resolveLanguage(String? saved) => switch (saved) {
  'en' => AppLocale.en,
  _ => AppLocale.vi,
};

/// Gọi một lần lúc mở app, trước màn đầu. Lỗi đọc thì giữ tiếng Việt.
Future<void> loadSavedLanguage(KeyValueStore store) async {
  String? saved;
  try {
    saved = await store.read(languageKey);
  } catch (_) {
    // Không đọc được: dùng mặc định.
  }
  LocaleSettings.setLocaleSync(resolveLanguage(saved));
}

/// Đổi ngôn ngữ: mọi màn đổi ngay, rồi lưu lại.
Future<void> setLanguage(KeyValueStore store, AppLocale locale) async {
  LocaleSettings.setLocaleSync(locale);
  await store.write(languageKey, locale.languageCode);
}
