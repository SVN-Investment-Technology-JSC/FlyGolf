import { describe, expect, it } from 'vitest';

import { formatPhone, normalizePhone } from './phone';

describe('normalizePhone (BE-01, BE-02)', () => {
  it('nhận các cách viết số di động hợp lệ', () => {
    for (const input of ['0912345678', '912 345 678', '+84 912-345-678', '84912345678', '(091) 234.5678']) {
      expect(normalizePhone(input)).toBe('+84912345678');
    }
    expect(normalizePhone('0900000001')).toBe('+84900000001');
    expect(normalizePhone('0388123456')).toBe('+84388123456');
  });

  it('từ chối số bàn, thiếu số, chữ, rỗng', () => {
    for (const input of ['0212345678', '091234567', '09123456789', 'abc', '', '+1 912345678']) {
      expect(normalizePhone(input)).toBeNull();
    }
  });
});

describe('formatPhone', () => {
  it('chia nhóm 3 số để đọc', () => {
    expect(formatPhone('+84912345678')).toBe('+84 912 345 678');
  });

  it('giữ nguyên chuỗi không đúng dạng', () => {
    expect(formatPhone('0912')).toBe('0912');
  });
});
