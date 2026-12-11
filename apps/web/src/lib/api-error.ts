// API errors are translated by `code` (0005), the same way as the mobile app (`apps/mobile/lib/api/api_error.dart`).

export type ApiFieldError = { field: string; code: string; message?: string };
export type ApiErrorBody = { code?: string; message?: string; details?: { fields?: ApiFieldError[] } | null };
export type ErrorContext = 'otpRequest' | 'otpVerify';

/** Needs only two functions of `useTranslations('errors')`: translate and check whether a key exists. */
export type ErrorTranslator = { (key: string): string; has(key: string): boolean };

/**
 * Error message in the selected language. For a code without a key: Vietnamese uses the server `message`
 * (the API contract states it is Vietnamese), English uses a generic message.
 */
export function apiErrorMessage(
  t: ErrorTranslator,
  locale: string,
  status: number,
  body: ApiErrorBody | null,
  context?: ErrorContext,
): string {
  const server = (m: string | undefined) => (locale === 'vi' && m ? m : null);
  if (status === 0) return t('code.NETWORK');
  const code = body?.code ?? (status === 429 ? 'RATE_LIMITED' : status >= 500 ? 'INTERNAL_ERROR' : undefined);
  if (code === 'RATE_LIMITED' && context) return t(`rateLimited.${context}`);
  if (code === 'VALIDATION_FAILED') {
    const fields = body?.details?.fields ?? [];
    const field = fields.find((f) => f.field === 'code') ?? fields[0];
    if (field) {
      const key = `field.${field.field}.${field.code}`;
      if (t.has(key)) return t(key);
      return server(field.message) ?? t('code.VALIDATION_FAILED');
    }
  }
  if (code && t.has(`code.${code}`)) return t(`code.${code}`);
  return server(body?.message) ?? t('unknown');
}
