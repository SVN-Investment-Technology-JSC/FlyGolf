import { ArgumentsHost, Catch, ExceptionFilter, HttpException, HttpStatus, Logger } from '@nestjs/common';

// Error codes per docs/api/conventions.md section 6 (components.schemas.ErrorCode).
export type ErrorCode =
  | 'BAD_REQUEST' | 'UNAUTHENTICATED' | 'FORBIDDEN' | 'NOT_FOUND' | 'VALIDATION_FAILED'
  | 'OUT_OF_COURSE_LIMITS' | 'FLIGHT_FULL' | 'ALREADY_REQUESTED' | 'HOST_CANNOT_JOIN'
  | 'RECRUITMENT_CLOSED' | 'COURSE_UNAVAILABLE' | 'INVALID_STATE' | 'STALE_VERSION' | 'RATE_LIMITED'
  | 'MFA_REQUIRED' | 'MFA_SETUP_REQUIRED' | 'INTERNAL_ERROR';

export interface FieldError { field: string; code: string; message: string }

export class ApiError extends HttpException {
  constructor(status: number, readonly code: ErrorCode, message: string, readonly details: unknown = null) {
    super({ code, message, details }, status);
  }
  static unauthenticated(message = 'Chưa đăng nhập hoặc phiên đã hết hạn.') {
    return new ApiError(HttpStatus.UNAUTHORIZED, 'UNAUTHENTICATED', message);
  }
  static forbidden(message = 'Bạn không có quyền thực hiện thao tác này.') {
    return new ApiError(HttpStatus.FORBIDDEN, 'FORBIDDEN', message);
  }
  static validation(fields: FieldError[], message = 'Dữ liệu chưa hợp lệ.') {
    return new ApiError(HttpStatus.UNPROCESSABLE_ENTITY, 'VALIDATION_FAILED', message, { fields });
  }
  static rateLimited(message = 'Bạn thao tác quá nhanh, vui lòng thử lại sau.') {
    return new ApiError(HttpStatus.TOO_MANY_REQUESTS, 'RATE_LIMITED', message);
  }
}

const BY_STATUS: Record<number, ErrorCode> = {
  400: 'BAD_REQUEST', 401: 'UNAUTHENTICATED', 403: 'FORBIDDEN', 404: 'NOT_FOUND',
  409: 'INVALID_STATE', 422: 'VALIDATION_FAILED', 429: 'RATE_LIMITED',
};

interface Res { status(code: number): Res; json(body: unknown): void }

// Every error is returned as { code, message, details } (S3).
@Catch()
export class ApiErrorFilter implements ExceptionFilter {
  private readonly log = new Logger('ApiError');

  catch(exception: unknown, host: ArgumentsHost) {
    const res = host.switchToHttp().getResponse<Res>();
    if (exception instanceof ApiError) {
      const status = exception.getStatus();
      return res.status(status).json({ status, code: exception.code, message: exception.message, details: exception.details });
    }
    if (exception instanceof HttpException) {
      const status = exception.getStatus();
      const body = exception.getResponse();
      const message = typeof body === 'string' ? body : (body as { message?: string | string[] }).message;
      return res.status(status).json({
        status,
        code: BY_STATUS[status] ?? (status >= 500 ? 'INTERNAL_ERROR' : 'BAD_REQUEST'),
        message: Array.isArray(message) ? message.join('; ') : (message ?? 'Yêu cầu không hợp lệ.'),
        details: null,
      });
    }
    this.log.error(exception instanceof Error ? exception.stack : String(exception));
    return res.status(500).json({ status: 500, code: 'INTERNAL_ERROR', message: 'Hệ thống đang gặp sự cố, vui lòng thử lại sau.', details: null });
  }
}
