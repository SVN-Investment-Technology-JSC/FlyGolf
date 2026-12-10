import { File } from 'expo-file-system';
import { Platform } from 'react-native';

import type { Area, AuthSession, GolferProfile, GolferProfileUpdate, Me } from '@flygolf/api-client';

import { tokenStore } from '@/lib/auth/token-store';

import { createApiClient } from './client';
import { API_URL } from './config';
import { assetUrl } from './url';

export { ApiError, fieldMessage, messageFor, type ErrorContext } from './errors';
export { API_URL };

let sessionExpiredListener: (() => void) | null = null;

/** `SessionProvider` đăng ký để về màn đăng nhập khi refresh token hết hạn. */
export function onSessionExpired(listener: (() => void) | null) {
  sessionExpiredListener = listener;
}

export const api = createApiClient({
  baseUrl: API_URL,
  store: tokenStore,
  onSessionExpired: () => sessionExpiredListener?.(),
});

/** URL đầy đủ của ảnh API trả về (ví dụ `avatarUrl`). */
export const fullAssetUrl = (path: string | null | undefined) => assetUrl(path, API_URL);

// ---------------------------------------------------------------- Đăng nhập (T06)

export type OtpRequestResult = { expiresInSeconds: number; resendAfterSeconds: number };

export const authApi = {
  requestOtp: (phone: string) =>
    api.request<OtpRequestResult>('/auth/otp/request', { method: 'POST', body: { phone }, auth: false }),

  /** Số chưa có tài khoản: không gửi `displayName`, `termsVersion` thì API trả 422 REQUIRED, mã chưa bị dùng. */
  verifyOtp: (input: { phone: string; code: string; displayName?: string; termsVersion?: string }) =>
    api.request<AuthSession>('/auth/otp/verify', {
      method: 'POST',
      body: { ...input, client: 'mobile' },
      auth: false,
    }),

  logout: () => api.request<void>('/auth/logout', { method: 'POST' }),

  me: () => api.request<Me>('/me'),
};

// ---------------------------------------------------------------- Hồ sơ golfer (PR #28)

export type PickedImage = { uri: string; mimeType?: string | null; fileName?: string | null };

export const profileApi = {
  /** `all: true`: mọi khu vực đang bật, kể cả nơi chưa có sân (dùng cho hồ sơ golfer). */
  listAreas: (all = true) => api.request<{ items: Area[] }>('/areas', { query: { all: all ? 'true' : undefined } }),

  update: (body: GolferProfileUpdate) => api.request<GolferProfile>('/me/profile', { method: 'PATCH', body }),

  uploadAvatar: async (image: PickedImage) => {
    const type = image.mimeType ?? 'image/jpeg';
    const ext = type === 'image/png' ? 'png' : type === 'image/webp' ? 'webp' : 'jpg';
    const name = image.fileName ?? `avatar.${ext}`;
    const form = new FormData();
    if (Platform.OS === 'web') {
      // Web: `uri` là blob:/data: URL; FormData của trình duyệt chỉ nhận Blob.
      form.append('file', await (await fetch(image.uri)).blob(), name);
    } else {
      // `fetch` của Expo SDK 58 (expo/fetch) không nhận object { uri, name, type }; nó đọc
      // file qua `bytes()`, `name`, `type` nên dùng File của expo-file-system (tên, loại lấy từ file đã chọn).
      form.append('file', new File(image.uri) as unknown as Blob);
    }
    return api.request<{ avatarUrl: string }>('/me/avatar', { method: 'POST', form });
  },
};
