// Pure helpers for the per-audience form on /portal/pricing: API data ↔ form strings, and client validation
// that mirrors apps/api courses.service.ts `upsertAudienceConfig` (integers, min ≥ 1, max ≥ min, price ≥ 0).

import type { AudienceConfig, AudienceConfigInput } from '@/lib/api/types';
// Relative import: vitest runs without the @/ alias.
import { groupDigits, parseAmount } from '../../../lib/format';

/** Audiences open in the MVP, in display order (BRD FR-12). `team` is P1 and not shown. */
export const MVP_AUDIENCES = ['single_join', 'full_group'] as const;
export type MvpAudience = (typeof MVP_AUDIENCES)[number];

/** Max length of the free-text fields (eligibility, cancellation policy). */
export const TEXT_MAX = 500;

export type AudienceFormValues = {
  minPlayers: string;
  maxPlayers: string;
  /** Digits grouped with dots while typing, e.g. "1.500.000"; empty means no price. */
  referencePricePerPersonVnd: string;
  eligibilityText: string;
  cancellationPolicyText: string;
};

export type AudienceField = keyof AudienceFormValues;

/** Field names as the API reports them in 422 `details.fields`; same as the form fields. */
export const AUDIENCE_FIELDS: readonly AudienceField[] = [
  'minPlayers',
  'maxPlayers',
  'referencePricePerPersonVnd',
  'eligibilityText',
  'cancellationPolicyText',
];

/** Error codes, translated under `portal.pricing.errors.*` (`tooLong` uses `portal.form.tooLong`). */
export type AudienceErrorCode = 'required' | 'integer' | 'minAtLeastOne' | 'maxBelowMin' | 'price' | 'tooLong';

export type AudienceFormErrors = Partial<Record<AudienceField, AudienceErrorCode>>;

export type AudienceFormResult = { ok: true; input: AudienceConfigInput } | { ok: false; errors: AudienceFormErrors };

/** Current config → form strings. Without a config (course not published) every field is empty. */
export function toFormValues(config: AudienceConfig | null | undefined): AudienceFormValues {
  return {
    minPlayers: config ? String(config.minPlayers) : '',
    maxPlayers: config ? String(config.maxPlayers) : '',
    referencePricePerPersonVnd:
      config?.referencePricePerPersonVnd != null ? groupDigits(String(config.referencePricePerPersonVnd)) : '',
    eligibilityText: config?.eligibilityText ?? '',
    cancellationPolicyText: config?.cancellationPolicyText ?? '',
  };
}

type IntResult = { value: number } | { error: AudienceErrorCode };

function parsePlayers(raw: string): IntResult {
  const s = raw.trim();
  if (s === '') return { error: 'required' };
  if (!/^-?\d+$/.test(s)) return { error: 'integer' };
  const value = Number(s);
  return value < 1 ? { error: 'minAtLeastOne' } : { value };
}

const optionalText = (raw: string): string | null => raw.trim() || null;

/**
 * Validates the form and builds the full PUT body. Always returns every field: the API saves an omitted
 * text field as null, so the body must carry them all.
 */
export function validateAudienceForm(values: AudienceFormValues): AudienceFormResult {
  const errors: AudienceFormErrors = {};

  const min = parsePlayers(values.minPlayers);
  const max = parsePlayers(values.maxPlayers);
  if ('error' in min) errors.minPlayers = min.error;
  if ('error' in max) errors.maxPlayers = max.error;
  if ('value' in min && 'value' in max && max.value < min.value) errors.maxPlayers = 'maxBelowMin';

  const price = parseAmount(values.referencePricePerPersonVnd);
  if (price !== null && (!Number.isSafeInteger(price) || price < 0)) errors.referencePricePerPersonVnd = 'price';

  if (values.eligibilityText.trim().length > TEXT_MAX) errors.eligibilityText = 'tooLong';
  if (values.cancellationPolicyText.trim().length > TEXT_MAX) errors.cancellationPolicyText = 'tooLong';

  if (Object.keys(errors).length > 0 || !('value' in min) || !('value' in max)) return { ok: false, errors };

  return {
    ok: true,
    input: {
      minPlayers: min.value,
      maxPlayers: max.value,
      referencePricePerPersonVnd: price,
      eligibilityText: optionalText(values.eligibilityText),
      cancellationPolicyText: optionalText(values.cancellationPolicyText),
    },
  };
}
