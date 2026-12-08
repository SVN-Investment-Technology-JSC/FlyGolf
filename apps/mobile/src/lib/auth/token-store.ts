import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';

import type { StoredTokens, TokenStore } from '@/lib/api/client';

// 0002-S2: token mobile lưu bằng expo-secure-store (Keychain trên iOS, Keystore trên Android).
// Expo web không có secure-store: dùng localStorage, chỉ để xem nhanh giao diện khi dev.
const KEY = 'fg.session';

function parse(raw: string | null): StoredTokens | null {
  if (!raw) return null;
  try {
    const v = JSON.parse(raw) as Partial<StoredTokens>;
    if (typeof v.accessToken === 'string' && typeof v.refreshToken === 'string') {
      return { accessToken: v.accessToken, refreshToken: v.refreshToken, accessExpiresAt: Number(v.accessExpiresAt) || 0 };
    }
  } catch {
    // Dữ liệu hỏng: coi như chưa đăng nhập.
  }
  return null;
}

const webStore: TokenStore = {
  async get() {
    return parse(globalThis.localStorage?.getItem(KEY) ?? null);
  },
  async set(tokens) {
    globalThis.localStorage?.setItem(KEY, JSON.stringify(tokens));
  },
  async clear() {
    globalThis.localStorage?.removeItem(KEY);
  },
};

const nativeStore: TokenStore = {
  async get() {
    return parse(await SecureStore.getItemAsync(KEY));
  },
  async set(tokens) {
    await SecureStore.setItemAsync(KEY, JSON.stringify(tokens));
  },
  async clear() {
    await SecureStore.deleteItemAsync(KEY);
  },
};

export const tokenStore: TokenStore = Platform.OS === 'web' ? webStore : nativeStore;
