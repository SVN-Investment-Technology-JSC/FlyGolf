import { apiErrorMessage, type ApiErrorBody, type ErrorTranslator } from './api-error';

export type FieldErrors = Record<string, string>;

/**
 * Splits an API error into messages under each field (422 `details.fields`) and one message for the form.
 * A field the form does not show falls back to the form message, so nothing is lost.
 */
export function splitApiError(
  t: ErrorTranslator,
  locale: string,
  status: number,
  body: ApiErrorBody | null,
  shownFields: readonly string[],
): { fields: FieldErrors; form: string | null } {
  const fields: FieldErrors = {};
  const list = body?.code === 'VALIDATION_FAILED' ? (body.details?.fields ?? []) : [];
  for (const f of list) {
    if (!shownFields.includes(f.field) || fields[f.field]) continue;
    fields[f.field] = apiErrorMessage(t, locale, status, { code: 'VALIDATION_FAILED', details: { fields: [f] } });
  }
  const unshown = list.some((f) => !shownFields.includes(f.field));
  const form = list.length > 0 && !unshown ? null : apiErrorMessage(t, locale, status, body);
  return { fields, form };
}
