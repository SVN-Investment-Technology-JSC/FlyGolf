import type { ApiErrorBody, ApiErrorCode } from '@flygolf/api-client';

/** Lỗi do app tự đặt khi không có phản hồi từ API (mất mạng, hết giờ chờ). */
export type LocalErrorCode = 'NETWORK';

type FieldErrorItem = NonNullable<NonNullable<ApiErrorBody['details']>['fields']>[number];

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

export const NETWORK_MESSAGE = 'Không kết nối được. Kiểm tra mạng rồi thử lại.';
const SERVER_MESSAGE = 'Hệ thống đang gặp sự cố. Vui lòng thử lại sau.';
const UNKNOWN_MESSAGE = 'Có lỗi xảy ra. Vui lòng thử lại.';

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

/** Câu tiếng Việt để hiện cho người dùng. Mã chưa biết thì dùng `message` của server (đã là tiếng Việt). */
export function messageFor(error: unknown): string {
  if (!(error instanceof ApiError)) return UNKNOWN_MESSAGE;
  switch (error.code) {
    case 'NETWORK':
      return NETWORK_MESSAGE;
    case 'UNAUTHENTICATED':
      return 'Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.';
    case 'RATE_LIMITED':
      return error.message || 'Bạn thao tác quá nhanh. Vui lòng thử lại sau.';
    case 'FORBIDDEN':
      return error.message || 'Bạn không có quyền thực hiện thao tác này.';
    case 'INTERNAL_ERROR':
      return SERVER_MESSAGE;
    case 'VALIDATION_FAILED': {
      const code = error.fieldError('code');
      if (code?.code === 'INVALID') return 'Mã OTP không đúng.';
      if (code?.code === 'EXPIRED') return 'Mã OTP đã hết hạn. Vui lòng gửi lại mã.';
      return error.fields[0]?.message || error.message || UNKNOWN_MESSAGE;
    }
    default:
      if (error.status >= 500) return SERVER_MESSAGE;
      return error.message || UNKNOWN_MESSAGE;
  }
}
