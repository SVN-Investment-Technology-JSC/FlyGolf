import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';

import i18n, { DEFAULT_LANGUAGE, isLanguage, type Language } from './i18n';

// Ngôn ngữ người dùng chọn, lưu trên máy (cùng chỗ với token; web dùng localStorage như token-store).
const KEY = 'fg.language';

async function readSaved(): Promise<string | null> {
  if (Platform.OS === 'web') return globalThis.localStorage?.getItem(KEY) ?? null;
  return SecureStore.getItemAsync(KEY);
}

async function writeSaved(lng: Language): Promise<void> {
  if (Platform.OS === 'web') globalThis.localStorage?.setItem(KEY, lng);
  else await SecureStore.setItemAsync(KEY, lng);
}

function applyDocumentLang(lng: Language) {
  if (Platform.OS === 'web' && typeof document !== 'undefined') document.documentElement.lang = lng;
}

/** Chưa chọn hoặc giá trị hỏng thì dùng tiếng Việt (không theo ngôn ngữ máy). */
export function resolveLanguage(saved: string | null | undefined): Language {
  return isLanguage(saved) ? saved : DEFAULT_LANGUAGE;
}

/** Gọi một lần lúc mở app, trước màn đầu. Lỗi đọc thì giữ tiếng Việt. */
export async function loadSavedLanguage(): Promise<void> {
  let saved: string | null = null;
  try {
    saved = await readSaved();
  } catch {
    // Không đọc được: dùng mặc định.
  }
  const lng = resolveLanguage(saved);
  if (i18n.language !== lng) await i18n.changeLanguage(lng);
  applyDocumentLang(lng);
}

/** Đổi ngôn ngữ: áp dụng ngay cho mọi màn đang dùng useTranslation, rồi lưu lại. */
export async function setLanguage(lng: Language): Promise<void> {
  await i18n.changeLanguage(lng);
  applyDocumentLang(lng);
  await writeSaved(lng);
}
