import '../i18n/strings.g.dart';

/// One field error in `details.fields[]`, for example `handicap`/`RANGE`.
class FieldError {
  const FieldError({required this.field, required this.code, this.message});

  final String field;
  final String code;
  final String? message;
}

/// API call error in the `{ code, message, details }` format (0002-S3, conventions section 6).
/// `code` stays a string so new API codes do not break the app. The app sets `NETWORK` itself when there is no response.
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

  /// Error for one request field, for example `fieldError('code')?.code == 'EXPIRED'`.
  FieldError? fieldError(String field) {
    for (final f in fields) {
      if (f.field == field) return f;
    }
    return null;
  }

  @override
  String toString() => 'ApiError($status, $code)';
}

/// Builds an [ApiError] from an error response; a malformed body gets a generic code based on the HTTP status.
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

/// Context for picking the right message when one `code` has several meanings (for example `RATE_LIMITED`).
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

/// Error message in the current language, translated by the API `code` (0005). Call it during build so that changing
/// the language changes the message; do not store the result in state. Codes without a key: Vietnamese uses the server `message`
/// (the contract says it is Vietnamese), English uses a generic message.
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
  // For these two codes the server states the reason (which limit, which permission is missing): Vietnamese keeps the server message.
  if (error.code == 'RATE_LIMITED' || error.code == 'FORBIDDEN') {
    final server = _serverFallback(error.message);
    if (server != null) return server;
  }
  final known = _lookup('errors.code.${error.code}');
  if (known != null) return known;
  if (error.status >= 500) return t.errors.code.INTERNAL_ERROR;
  return _serverFallback(error.message) ?? t.errors.unknown;
}

/// Message for a field error (`details.fields[]`).
String fieldMessage(FieldError field) =>
    _lookup('errors.field.${field.field}.${field.code}') ??
    _serverFallback(field.message) ??
    t.errors.code.VALIDATION_FAILED;
