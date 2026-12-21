import { describe, expect, it } from 'vitest';

import { formatDateTime, formatMoney, formatTimeZone, fromDateTimeInput, groupDigits, parseAmount, toDateTimeInput } from './format';

describe('tiền', () => {
  it('VND mặc định, không có số lẻ', () => {
    expect(formatMoney(2200000, 'vi').replace(/\s/g, ' ')).toBe('2.200.000 ₫');
    expect(formatMoney(2200000, 'en')).toBe('₫2,200,000');
  });

  it('USD, CNY có 2 số lẻ; KRW không có', () => {
    expect(formatMoney(25, 'en', 'USD')).toBe('$25.00');
    expect(formatMoney(25.5, 'vi', 'USD').replace(/\s/g, ' ')).toBe('25,50 US$');
    expect(formatMoney(180, 'en', 'CNY')).toBe('CN¥180.00');
    expect(formatMoney(35000, 'en', 'KRW')).toBe('₩35,000');
  });

  it('đọc số tiền gõ có dấu phân cách', () => {
    expect(parseAmount('2.300.000')).toBe(2300000);
    expect(parseAmount(' 2300000 ')).toBe(2300000);
    expect(parseAmount('₩35,000')).toBe(35000);
    expect(parseAmount('')).toBeNull();
    expect(parseAmount('-5')).toBeNaN();
    expect(parseAmount('abc')).toBeNaN();
    expect(groupDigits('2300000')).toBe('2.300.000');
    expect(groupDigits('2.30a0')).toBe('2.300');
  });
});

describe('giờ theo múi giờ người xem', () => {
  it('hiện theo múi giờ truyền vào, không theo máy chạy test', () => {
    expect(formatDateTime('2026-12-20T00:30:00Z', 'Asia/Ho_Chi_Minh')).toBe('07:30 20/12/2026');
    expect(formatDateTime('2026-12-20T00:30:00Z', 'Asia/Seoul')).toBe('09:30 20/12/2026');
    expect(formatDateTime('2026-12-20T00:30:00Z', 'America/New_York')).toBe('19:30 19/12/2026');
    expect(toDateTimeInput('2026-12-19T23:30:00Z', 'Asia/Ho_Chi_Minh')).toBe('2026-12-20T06:30');
    expect(toDateTimeInput('2026-12-19T23:30:00Z', 'Asia/Shanghai')).toBe('2026-12-20T07:30');
  });

  it('đọc ô ngày giờ theo múi giờ, gửi kèm độ lệch của múi đó', () => {
    expect(fromDateTimeInput('2026-12-20T06:30', 'Asia/Ho_Chi_Minh')).toBe('2026-12-20T06:30:00+07:00');
    expect(fromDateTimeInput('2026-12-20T06:30', 'Asia/Seoul')).toBe('2026-12-20T06:30:00+09:00');
    expect(fromDateTimeInput('2026-12-20T06:30', 'UTC')).toBe('2026-12-20T06:30:00+00:00');
    expect(new Date(fromDateTimeInput('2026-12-20T06:30', 'Asia/Ho_Chi_Minh')!).toISOString()).toBe(
      '2026-12-19T23:30:00.000Z',
    );
    expect(fromDateTimeInput('', 'Asia/Ho_Chi_Minh')).toBeNull();
    expect(fromDateTimeInput('20/12/2026', 'Asia/Ho_Chi_Minh')).toBeNull();
    expect(fromDateTimeInput('2026-02-31T06:30', 'Asia/Ho_Chi_Minh')).toBeNull();
  });

  it('nhãn múi giờ có độ lệch GMT', () => {
    expect(formatTimeZone('Asia/Ho_Chi_Minh')).toBe('GMT+7 (Asia/Ho_Chi_Minh)');
    expect(formatTimeZone('Asia/Seoul')).toBe('GMT+9 (Asia/Seoul)');
    expect(formatTimeZone('America/New_York', new Date('2026-07-01T00:00:00Z'))).toBe('GMT-4 (America/New_York)');
  });

  it('múi giờ có giờ mùa hè: dùng đúng độ lệch, bỏ giờ không tồn tại', () => {
    expect(fromDateTimeInput('2026-07-01T09:00', 'America/New_York')).toBe('2026-07-01T09:00:00-04:00');
    expect(fromDateTimeInput('2026-12-01T09:00', 'America/New_York')).toBe('2026-12-01T09:00:00-05:00');
    // 08/03/2026 02:30 is skipped when New York moves to daylight saving time.
    expect(fromDateTimeInput('2026-03-08T02:30', 'America/New_York')).toBeNull();
  });
});
