// 0005: chữ giao diện nằm trong messages/*.json, khoá lồng theo màn. Mặc định tiếng Việt,
// không theo ngôn ngữ trình duyệt. Lựa chọn lưu ở cookie, URL không đổi.
export const LOCALES = ['vi', 'en'] as const;
export type Locale = (typeof LOCALES)[number];
export const DEFAULT_LOCALE: Locale = 'vi';
export const LOCALE_COOKIE = 'NEXT_LOCALE';

export function isLocale(value: unknown): value is Locale {
  return typeof value === 'string' && (LOCALES as readonly string[]).includes(value);
}

/** Cookie chưa có hoặc giá trị lạ thì dùng tiếng Việt. */
export function resolveLocale(value: string | null | undefined): Locale {
  return isLocale(value) ? value : DEFAULT_LOCALE;
}
