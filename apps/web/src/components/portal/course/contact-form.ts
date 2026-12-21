// Pure validation for the course contact form (`PATCH /partner/courses/{courseId}`, T15 FR-31).
// Email rules mirror the API (courses `updateContact`); phone numbers may be foreign (PR #40 review)
// while the API still checks Vietnamese ones only. The API stays the source of truth and its 422 errors are shown under the same fields.

import type { ContactUpdateInput } from '@/lib/api/types';

export const CONTACT_EMAIL_MAX = 254;

export type ContactField = 'contactPhone' | 'contactEmail';
export type ContactErrorKind = 'required' | 'invalidPhone' | 'invalidEmail' | 'tooLong';
export type ContactErrors = Partial<Record<ContactField, ContactErrorKind>>;
export type ContactValues = { contactPhone: string; contactEmail: string };

/**
 * Phone number → E.164 (`+<country code><number>`), or `null` if it is not one.
 * - Vietnamese numbers may be typed locally: 0xxxxxxxxx, 84xxxxxxxxx or +84xxxxxxxxx (9 digits after the prefix).
 * - Other countries need `+` and their code: `+82 10 1234 5678` (8–15 digits in total).
 * The country is not fixed to Vietnam (PR #40 review); the API may still refuse a foreign number for now,
 * its 422 is then shown under the field.
 */
export function normalizePhone(raw: string): string | null {
  const digits = raw.replace(/[\s.\-()]/g, '');
  if (/^0[1-9]\d{8}$/.test(digits)) return `+84${digits.slice(1)}`;
  if (/^84[1-9]\d{8}$/.test(digits)) return `+${digits}`;
  if (/^\+84/.test(digits)) return /^\+84[1-9]\d{8}$/.test(digits) ? digits : null;
  if (/^\+[1-9]\d{7,14}$/.test(digits)) return digits;
  return null;
}

/**
 * Stored E.164 number → how people write it: Vietnamese numbers locally ("0912 345 678"),
 * other countries with their code ("+82 1012345678"). Anything else is shown as stored.
 */
export function formatPhone(stored: string | null | undefined): string {
  if (!stored) return '';
  const vn = /^\+84(\d{9})$/.exec(stored);
  if (vn) {
    const local = `0${vn[1]}`;
    return `${local.slice(0, 4)} ${local.slice(4, 7)} ${local.slice(7)}`;
  }
  // Country codes are 1–3 digits; without a library we cannot split them reliably, so keep the number whole.
  return stored;
}

/**
 * The phone is required: FlyGolf calls it to verify partners and golfers see it on the course page.
 * The current email cannot be read from the API, so an empty email field means "keep the current email"
 * and the field is sent only when filled in.
 */
export function validateContact(values: ContactValues): { errors: ContactErrors; body: ContactUpdateInput | null } {
  const errors: ContactErrors = {};
  const phone = values.contactPhone.trim();
  const email = values.contactEmail.trim().toLowerCase();

  let contactPhone: string | null = null;
  if (!phone) errors.contactPhone = 'required';
  else {
    contactPhone = normalizePhone(phone);
    if (!contactPhone) errors.contactPhone = 'invalidPhone';
  }

  if (email) {
    if (email.length > CONTACT_EMAIL_MAX) errors.contactEmail = 'tooLong';
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) errors.contactEmail = 'invalidEmail';
  }

  if (Object.keys(errors).length > 0 || !contactPhone) return { errors, body: null };
  return { errors, body: email ? { contactPhone, contactEmail: email } : { contactPhone } };
}
