import { describe, expect, it } from 'vitest';

import { normalizeVnPhone, toLocalPhone, validateContact } from './contact-form';

describe('normalizeVnPhone', () => {
  it('accepts the three forms the API accepts', () => {
    expect(normalizeVnPhone('0912 345 678')).toBe('+84912345678');
    expect(normalizeVnPhone('84912345678')).toBe('+84912345678');
    expect(normalizeVnPhone('+84 912.345-678')).toBe('+84912345678');
  });

  it('rejects numbers the API rejects', () => {
    expect(normalizeVnPhone('091234567')).toBeNull(); // 9 digits
    expect(normalizeVnPhone('02838485555')).toBeNull(); // 11-digit landline: API does not accept it yet
    expect(normalizeVnPhone('0012345678')).toBeNull();
    expect(normalizeVnPhone('abc')).toBeNull();
  });
});

describe('toLocalPhone', () => {
  it('shows a stored number in local form', () => {
    expect(toLocalPhone('+84912345678')).toBe('0912 345 678');
    expect(toLocalPhone(null)).toBe('');
    expect(toLocalPhone('028 3848 5555')).toBe('028 3848 5555');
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
