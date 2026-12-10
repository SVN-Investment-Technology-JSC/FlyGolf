import Constants from 'expo-constants';
import { Platform } from 'react-native';

/**
 * Gốc API, có `/api/v1`. Đặt bằng `EXPO_PUBLIC_API_URL` trong `apps/mobile/.env.local`.
 *
 * Chưa đặt thì ở bản dev tự dùng gateway local (`pnpm dev`, cổng 8080) trên máy đang chạy Metro:
 * điện thoại thật cùng Wi-Fi gọi được qua IP LAN, Android emulator dùng 10.0.2.2.
 */
function resolveApiUrl(): string {
  const fromEnv = process.env.EXPO_PUBLIC_API_URL?.trim();
  if (fromEnv) return fromEnv.replace(/\/$/, '');

  const devHost = Constants.expoConfig?.hostUri?.split(':')[0];
  if (__DEV__ && devHost && devHost !== 'localhost' && devHost !== '127.0.0.1') {
    return `http://${devHost}:8080/api/v1`;
  }
  if (Platform.OS === 'android') return 'http://10.0.2.2:8080/api/v1';
  return 'http://localhost:8080/api/v1';
}

export const API_URL = resolveApiUrl();
