// Pure validation for the course contact form (`PATCH /partner/courses/{courseId}`, T15 FR-31).
// Rules mirror the API (apps/api auth `normalizePhone`, courses `updateContact`) so most mistakes are caught
// before a request; the API stays the source of truth and its 422 errors are shown under the same fields.

import type { ContactUpdateInput } from '@/lib/api/types';

export const CONTACT_EMAIL_MAX = 254;

export type ContactField = 'contactPhone' | 'contactEmail';
export type ContactErrorKind = 'required' | 'invalidPhone' | 'invalidEmail' | 'tooLong';
export type ContactErrors = Partial<Record<ContactField, ContactErrorKind>>;
export type ContactValues = { contactPhone: string; contactEmail: string };

/** Vietnamese number as the API accepts it: 0xxxxxxxxx, 84xxxxxxxxx or +84xxxxxxxxx (9 digits after the prefix). */
export function normalizeVnPhone(raw: string): string | null {
  const digits = raw.replace(/[\s.\-()]/g, '');
  if (/^0[1-9]\d{8}$/.test(digits)) return `+84${digits.slice(1)}`;
  if (/^84[1-9]\d{8}$/.test(digits)) return `+${digits}`;
  if (/^\+84[1-9]\d{8}$/.test(digits)) return digits;
  return null;
}

/** "+84283848555" → "0283 848 555" style for showing a stored number in the input. */
export function toLocalPhone(stored: string | null | undefined): string {
  if (!stored) return '';
  const m = /^\+84(\d{9})$/.exec(stored);
  if (!m) return stored;
  const local = `0${m[1]}`;
  return `${local.slice(0, 4)} ${local.slice(4, 7)} ${local.slice(7)}`;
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
    contactPhone = normalizeVnPhone(phone);
    if (!contactPhone) errors.contactPhone = 'invalidPhone';
  }

  if (email) {
    if (email.length > CONTACT_EMAIL_MAX) errors.contactEmail = 'tooLong';
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) errors.contactEmail = 'invalidEmail';
  }

  if (Object.keys(errors).length > 0 || !contactPhone) return { errors, body: null };
  return { errors, body: email ? { contactPhone, contactEmail: email } : { contactPhone } };
}
