import '../i18n/strings.g.dart';

/// Một lỗi theo trường trong `details.fields[]`, ví dụ `handicap`/`RANGE`.
class FieldError {
  const FieldError({required this.field, required this.code, this.message});

  final String field;
  final String code;
  final String? message;
}

/// Lỗi gọi API theo định dạng `{ code, message, details }` (0002-S3, conventions mục 6).
/// `code` giữ dạng chuỗi để mã mới của API không làm app lỗi. `NETWORK` do app tự đặt khi không có phản hồi.
class ApiError implements Exception {
  const ApiError(
    this.status,
    this.code, [
    this.message = '',
    this.fields = const [],
  ]);

  static const network = 'NETWORK';

  final int status;
  final String code;
  final String message;
  final List<FieldError> fields;

  /// Lỗi của một trường trong request, ví dụ `fieldError('code')?.code == 'EXPIRED'`.
  FieldError? fieldError(String field) {
    for (final f in fields) {
      if (f.field == field) return f;
    }
    return null;
  }

  @override
  String toString() => 'ApiError($status, $code)';
}

/// Dựng [ApiError] từ phản hồi lỗi; body không đúng định dạng thì dùng mã chung theo mã HTTP.
ApiError toApiError(int status, Object? body) {
  if (body is Map && body['code'] is String) {
    final details = body['details'];
    final rawFields = details is Map ? details['fields'] : null;
    final fields = <FieldError>[
      if (rawFields is List)
        for (final f in rawFields)
          if (f is Map && f['field'] is String && f['code'] is String)
            FieldError(
              field: f['field'] as String,
              code: f['code'] as String,
              message: f['message'] is String ? f['message'] as String : null,
            ),
    ];
    final message = body['message'] is String ? body['message'] as String : '';
    return ApiError(status, body['code'] as String, message, fields);
  }
  return ApiError(status, switch (status) {
    401 => 'UNAUTHENTICATED',
    403 => 'FORBIDDEN',
    404 => 'NOT_FOUND',
    429 => 'RATE_LIMITED',
    >= 500 => 'INTERNAL_ERROR',
    _ => 'BAD_REQUEST',
  });
}

/// Ngữ cảnh để chọn câu đúng khi cùng một `code` có nhiều nghĩa (ví dụ `RATE_LIMITED`).
enum ErrorContext { otpRequest, otpVerify }

String? _lookup(String key) {
  final value = t[key];
  return value is String ? value : null;
}

String? _serverFallback(String? message) =>
    LocaleSettings.currentLocale == AppLocale.vi &&
        message != null &&
        message.isNotEmpty
    ? message
    : null;

/// Câu lỗi theo ngôn ngữ đang chọn, dịch theo `code` của API (0005). Gọi lúc build để đổi ngôn ngữ
/// là đổi câu; không lưu kết quả vào state. Mã chưa có khoá: tiếng Việt dùng `message` của server
/// (hợp đồng: tiếng Việt), tiếng Anh dùng câu chung.
String messageFor(Object? error, {ErrorContext? context}) {
  if (error is! ApiError) return t.errors.unknown;
  if (error.code == 'RATE_LIMITED' && context != null) {
    return _lookup('errors.rateLimited.${context.name}') ?? t.errors.unknown;
  }
  if (error.code == 'VALIDATION_FAILED') {
    final field =
        error.fieldError('code') ??
        (error.fields.isEmpty ? null : error.fields.first);
    if (field != null) return fieldMessage(field);
  }
  // Hai mã này server ghi rõ lý do (giới hạn nào, thiếu quyền gì): tiếng Việt giữ câu của server.
  if (error.code == 'RATE_LIMITED' || error.code == 'FORBIDDEN') {
    final server = _serverFallback(error.message);
    if (server != null) return server;
  }
  final known = _lookup('errors.code.${error.code}');
  if (known != null) return known;
  if (error.status >= 500) return t.errors.code.INTERNAL_ERROR;
  return _serverFallback(error.message) ?? t.errors.unknown;
}

/// Câu cho một lỗi theo trường (`details.fields[]`).
String fieldMessage(FieldError field) =>
    _lookup('errors.field.${field.field}.${field.code}') ??
    _serverFallback(field.message) ??
    t.errors.code.VALIDATION_FAILED;
