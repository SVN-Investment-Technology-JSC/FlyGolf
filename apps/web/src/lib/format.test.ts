import { describe, expect, it } from 'vitest';

import { formatVnDateTime, formatVnd, fromVnInput, groupDigits, parseVnd, toVnInput } from './format';

describe('VNĐ', () => {
  it('định dạng theo ngôn ngữ', () => {
    expect(formatVnd(2200000, 'vi').replace(/\s/g, ' ')).toBe('2.200.000 ₫');
    expect(formatVnd(2200000, 'en')).toBe('₫2,200,000');
  });

  it('đọc số người dùng gõ', () => {
    expect(parseVnd('2.300.000')).toBe(2300000);
    expect(parseVnd(' 2300000 ')).toBe(2300000);
    expect(parseVnd('')).toBeNull();
    expect(parseVnd('-5')).toBeNaN();
    expect(parseVnd('abc')).toBeNaN();
    expect(groupDigits('2300000')).toBe('2.300.000');
    expect(groupDigits('2.30a0')).toBe('2.300');
  });
});

describe('giờ Việt Nam', () => {
  it('hiện theo giờ Việt Nam dù máy ở múi giờ khác', () => {
    // 00:30 UTC is 07:30 in Vietnam.
    expect(formatVnDateTime('2026-12-20T00:30:00Z')).toBe('07:30 20/12/2026');
    expect(toVnInput('2026-12-19T23:30:00Z')).toBe('2026-12-20T06:30');
  });

  it('đọc ô ngày giờ là giờ Việt Nam', () => {
    expect(fromVnInput('2026-12-20T06:30')).toBe('2026-12-20T06:30:00+07:00');
    expect(new Date(fromVnInput('2026-12-20T06:30')!).toISOString()).toBe('2026-12-19T23:30:00.000Z');
    expect(fromVnInput('')).toBeNull();
    expect(fromVnInput('20/12/2026')).toBeNull();
  });
});
