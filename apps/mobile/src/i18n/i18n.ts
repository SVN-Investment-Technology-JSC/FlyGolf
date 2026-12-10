import { createInstance } from 'i18next';
import { initReactI18next } from 'react-i18next';

import en from './locales/en.json';
import vi from './locales/vi.json';

// 0005: chữ giao diện lấy từ locales/*.json, khoá lồng theo màn. Mặc định và dự phòng là tiếng Việt.
// File này không đụng tới React Native để unit test dùng được; lưu ngôn ngữ ở ./language.ts.

export const LANGUAGES = ['vi', 'en'] as const;
export type Language = (typeof LANGUAGES)[number];
export const DEFAULT_LANGUAGE: Language = 'vi';

export function isLanguage(v: unknown): v is Language {
  return typeof v === 'string' && (LANGUAGES as readonly string[]).includes(v);
}

export const resources = {
  vi: { translation: vi },
  en: { translation: en },
} as const;

// Instance riêng của app; react-i18next lấy instance này qua initReactI18next.
const i18n = createInstance();

i18n.use(initReactI18next).init({
  resources,
  lng: DEFAULT_LANGUAGE,
  fallbackLng: DEFAULT_LANGUAGE,
  supportedLngs: [...LANGUAGES],
  interpolation: { escapeValue: false }, // React tự escape
  returnNull: false,
  initAsync: false, // tài nguyên nằm sẵn trong bundle: khởi tạo đồng bộ, không chờ
});

export default i18n;
