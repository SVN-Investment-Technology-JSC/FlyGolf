import type { ApiErrorBody, ApiErrorCode } from '@flygolf/api-client';

import i18n from '../../i18n/i18n';

/** Lỗi do app tự đặt khi không có phản hồi từ API (mất mạng, hết giờ chờ). */
export type LocalErrorCode = 'NETWORK';

export type FieldErrorItem = NonNullable<NonNullable<ApiErrorBody['details']>['fields']>[number];

/** Lỗi gọi API theo định dạng `{ code, message, details }` (0002-S3, conventions mục 6). */
export class ApiError extends Error {
  readonly status: number;
  readonly code: ApiErrorCode | LocalErrorCode;
  readonly details: ApiErrorBody['details'];

  constructor(status: number, code: ApiErrorCode | LocalErrorCode, message: string, details: ApiErrorBody['details'] = null) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
    this.details = details;
  }

  get fields(): FieldErrorItem[] {
    return this.details?.fields ?? [];
  }

  /** Lỗi của một trường trong request, ví dụ `fieldError('code')?.code === 'EXPIRED'`. */
  fieldError(field: string): FieldErrorItem | undefined {
    return this.fields.find((f) => f.field === field);
  }
}

/** Dựng `ApiError` từ phản hồi lỗi; body không đúng định dạng thì dùng câu chung theo mã HTTP. */
export function toApiError(status: number, body: unknown): ApiError {
  if (body && typeof body === 'object' && 'code' in body && typeof (body as ApiErrorBody).code === 'string') {
    const b = body as ApiErrorBody;
    return new ApiError(status, b.code, typeof b.message === 'string' ? b.message : '', b.details ?? null);
  }
  if (status === 401) return new ApiError(status, 'UNAUTHENTICATED', '');
  if (status === 403) return new ApiError(status, 'FORBIDDEN', '');
  if (status === 404) return new ApiError(status, 'NOT_FOUND', '');
  if (status === 429) return new ApiError(status, 'RATE_LIMITED', '');
  return new ApiError(status, status >= 500 ? 'INTERNAL_ERROR' : 'BAD_REQUEST', '');
}

/** Ngữ cảnh để chọn câu đúng khi cùng một `code` có nhiều nghĩa (ví dụ `RATE_LIMITED`). */
export type ErrorContext = 'otpRequest' | 'otpVerify';

// Khoá dựng động (`errors.field.<field>.<code>`) không kiểm được kiểu: kiểm bằng i18n.exists trước khi dịch.
const tr = (key: string, opts?: Record<string, unknown>) => (i18n.t as unknown as (k: string, o?: Record<string, unknown>) => string)(key, opts);

/**
 * Câu lỗi theo ngôn ngữ đang chọn, dịch theo `code` của API (0005). Gọi lúc render để đổi ngôn ngữ là đổi câu;
 * không lưu kết quả vào state. Mã chưa có khoá: tiếng Việt dùng `message` của server (hợp đồng: tiếng Việt),
 * tiếng Anh dùng câu chung.
 */
export function messageFor(error: unknown, context?: ErrorContext): string {
  if (!(error instanceof ApiError)) return tr('errors.unknown');
  if (error.code === 'RATE_LIMITED' && context) return tr(`errors.rateLimited.${context}`);
  if (error.code === 'VALIDATION_FAILED') {
    const field = error.fieldError('code') ?? error.fields[0];
    if (field) return fieldMessage(field);
  }
  // Hai mã này server ghi rõ lý do (giới hạn nào, thiếu quyền gì): tiếng Việt giữ câu của server.
  if (error.code === 'RATE_LIMITED' || error.code === 'FORBIDDEN') {
    const server = serverFallback(error.message);
    if (server) return server;
  }
  const key = `errors.code.${error.code}`;
  if (i18n.exists(key)) return tr(key);
  if (error.status >= 500) return tr('errors.code.INTERNAL_ERROR');
  return serverFallback(error.message) ?? tr('errors.unknown');
}

/** Câu cho một lỗi theo trường (`details.fields[]`), ví dụ `handicap`/`RANGE`. */
export function fieldMessage(field: FieldErrorItem): string {
  const key = `errors.field.${field.field}.${field.code}`;
  if (i18n.exists(key)) return tr(key);
  return serverFallback(field.message) ?? tr('errors.code.VALIDATION_FAILED');
}

function serverFallback(message: string | undefined): string | null {
  return i18n.language === 'vi' && message ? message : null;
}
