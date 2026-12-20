import { describe, expect, it } from 'vitest';

import { normalizePhone, formatPhone, validateContact } from './contact-form';

describe('normalizePhone', () => {
  it('accepts the three Vietnamese forms', () => {
    expect(normalizePhone('0912 345 678')).toBe('+84912345678');
    expect(normalizePhone('84912345678')).toBe('+84912345678');
    expect(normalizePhone('+84 912.345-678')).toBe('+84912345678');
  });

  it('rejects invalid numbers', () => {
    expect(normalizePhone('091234567')).toBeNull(); // 9 digits
    expect(normalizePhone('02838485555')).toBeNull(); // 11-digit landline: API does not accept it yet
    expect(normalizePhone('0012345678')).toBeNull();
    expect(normalizePhone('abc')).toBeNull();
    expect(normalizePhone('+8491234567')).toBeNull(); // +84 with too few digits
  });

  it('accepts foreign numbers with + and a country code', () => {
    expect(normalizePhone('+82 10 1234 5678')).toBe('+821012345678');
    expect(normalizePhone('+86 138 0013 8000')).toBe('+8613800138000');
    expect(normalizePhone('+1 (212) 555-0100')).toBe('+12125550100');
    expect(normalizePhone('+0123456789')).toBeNull();
    expect(normalizePhone('+1234567')).toBeNull(); // 7 digits
    expect(normalizePhone('+1234567890123456')).toBeNull(); // 16 digits
  });
});

describe('formatPhone', () => {
  it('shows Vietnamese numbers locally, others as stored', () => {
    expect(formatPhone('+84912345678')).toBe('0912 345 678');
    expect(formatPhone(null)).toBe('');
    expect(formatPhone('028 3848 5555')).toBe('028 3848 5555');
    expect(formatPhone('+821012345678')).toBe('+821012345678');
  });
});

describe('validateContact', () => {
  it('requires a phone', () => {
    expect(validateContact({ contactPhone: ' ', contactEmail: '' })).toEqual({ errors: { contactPhone: 'required' }, body: null });
  });

  it('sends only the phone when the email is empty, keeping the current email', () => {
    expect(validateContact({ contactPhone: '0912345678', contactEmail: '' }).body).toEqual({ contactPhone: '+84912345678' });
  });

  it('lowercases and sends a valid email', () => {
    expect(validateContact({ contactPhone: '0912345678', contactEmail: ' San@Example.VN ' }).body).toEqual({
      contactPhone: '+84912345678',
      contactEmail: 'san@example.vn',
    });
  });

  it('reports a bad phone and a bad email together', () => {
    expect(validateContact({ contactPhone: '123', contactEmail: 'san@' })).toEqual({
      errors: { contactPhone: 'invalidPhone', contactEmail: 'invalidEmail' },
      body: null,
    });
  });

  it('limits the email length', () => {
    const long = `${'a'.repeat(250)}@x.vn`;
    expect(validateContact({ contactPhone: '0912345678', contactEmail: long }).errors).toEqual({ contactEmail: 'tooLong' });
  });
});
