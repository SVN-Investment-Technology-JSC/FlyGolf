import { describe, expect, it } from 'vitest';

import type { PartnerCourseRequest } from '../../../lib/api/types';
import {
  MAX_PAGES,
  REASON_MAX,
  PARTNER_NOTE_MAX,
  canRevoke,
  listPath,
  mergePages,
  parsePage,
  parseTab,
  rejectExtraMax,
  tabHref,
  teeTimeParts,
  validatePropose,
  validateReject,
  validateRevoke,
} from './request-logic';

const VN = 'Asia/Ho_Chi_Minh';

describe('tab và trang', () => {
  it('tab lạ hoặc trống về Đang chờ', () => {
    expect(parseTab(undefined)).toBe('pending');
    expect(parseTab('xyz')).toBe('pending');
    expect(parseTab(['done', 'pending'])).toBe('done');
    expect(parseTab('proposed')).toBe('proposed');
  });

  it('mỗi tab gọi đúng trạng thái, kèm sân đang chọn', () => {
    const q = (path: string) => new URL(`http://x${path}`).searchParams;
    expect(q(listPath('c1', 'pending', 1)).get('status')).toBe('pending');
    expect(q(listPath('c1', 'proposed', 1)).get('status')).toBe('change_requested');
    expect(q(listPath('c1', 'done', 2)).get('status')).toBe('confirmed,rejected,cancelled');
    expect(Object.fromEntries(q(listPath('c1', 'done', 2)))).toMatchObject({ courseId: 'c1', page: '2', pageSize: '20' });
  });

  it('số trang: số nguyên từ 1, có trần', () => {
    expect(parsePage(undefined)).toBe(1);
    expect(parsePage('0')).toBe(1);
    expect(parsePage('2.5')).toBe(1);
    expect(parsePage('3')).toBe(3);
    expect(parsePage('999')).toBe(MAX_PAGES);
  });

  it('đường dẫn tab: mặc định gọn', () => {
    expect(tabHref('pending')).toBe('/portal/requests');
    expect(tabHref('done')).toBe('/portal/requests?tab=done');
    expect(tabHref('pending', 2)).toBe('/portal/requests?page=2');
    expect(tabHref('proposed', 3)).toBe('/portal/requests?tab=proposed&page=3');
  });

  it('gộp trang bỏ yêu cầu trùng', () => {
    const r = (id: string) => ({ id }) as PartnerCourseRequest;
    expect(mergePages([[r('a'), r('b')], [r('b'), r('c')]]).map((x) => x.id)).toEqual(['a', 'b', 'c']);
  });

  it('chỉ thu hồi được khi đã xác nhận và Flight chưa chơi hoặc chưa huỷ', () => {
    const r = (status: string, flight: string) =>
      ({ status, flight: { status: flight } }) as unknown as PartnerCourseRequest;
    expect(canRevoke(r('confirmed', 'confirmed'))).toBe(true);
    expect(canRevoke(r('confirmed', 'recruiting'))).toBe(true);
    expect(canRevoke(r('confirmed', 'completed'))).toBe(false);
    expect(canRevoke(r('confirmed', 'cancelled'))).toBe(false);
    expect(canRevoke(r('rejected', 'ready'))).toBe(false);
  });
});

describe('teeTimeParts', () => {
  it('theo múi giờ truyền vào, kể cả khi giờ UTC đã sang ngày khác', () => {
    expect(teeTimeParts('2026-12-05T23:30:00Z', VN)).toEqual({ weekday: 'sun', date: '06/12/2026', time: '06:30' });
    expect(teeTimeParts('2026-12-06T06:30:00+07:00', VN)).toEqual({ weekday: 'sun', date: '06/12/2026', time: '06:30' });
    expect(teeTimeParts('2026-12-05T06:30:00+07:00', VN).weekday).toBe('sat');
    // 23:30 UTC on Saturday is already Sunday 08:30 in Seoul.
    expect(teeTimeParts('2026-12-05T23:30:00Z', 'Asia/Seoul')).toEqual({ weekday: 'sun', date: '06/12/2026', time: '08:30' });
  });
});

describe('validateReject', () => {
  it('phải chọn lý do', () => {
    expect(validateReject(null, '', 'abc')).toEqual({ errors: { preset: 'required' }, body: null });
  });

  it('lý do có sẵn: chỉ nhãn, hoặc nhãn + ". " + ghi thêm', () => {
    expect(validateReject('full', 'Kín giờ', '  ').body).toEqual({ reason: 'Kín giờ' });
    expect(validateReject('full', 'Kín giờ', ' Khung 06:30 đã kín ').body).toEqual({ reason: 'Kín giờ. Khung 06:30 đã kín' });
  });

  it('Khác bắt buộc ghi thêm và chỉ gửi phần ghi thêm', () => {
    expect(validateReject('other', 'Khác', ' ')).toEqual({ errors: { extra: 'required' }, body: null });
    expect(validateReject('other', 'Khác', 'Sân đóng sớm').body).toEqual({ reason: 'Sân đóng sớm' });
  });

  it('tổng lý do không quá 300 ký tự', () => {
    const label = 'Kín giờ';
    const max = rejectExtraMax('full', label);
    expect(max).toBe(REASON_MAX - label.length - 2);
    const ok = validateReject('full', label, 'a'.repeat(max));
    expect(ok.body?.reason.length).toBe(REASON_MAX);
    expect(validateReject('full', label, 'a'.repeat(max + 1))).toEqual({ errors: { extra: 'tooLong' }, body: null });
    expect(validateReject('other', 'Khác', 'a'.repeat(REASON_MAX)).body?.reason.length).toBe(REASON_MAX);
    expect(validateReject('other', 'Khác', 'a'.repeat(REASON_MAX + 1)).errors).toEqual({ extra: 'tooLong' });
  });
});

describe('validatePropose', () => {
  const requested = '2026-12-26T06:30:00+07:00';
  const now = new Date('2026-12-19T10:00:00+07:00').getTime();

  it('hợp lệ: gửi ISO kèm độ lệch múi giờ, ghi chú trống thì bỏ', () => {
    expect(validatePropose({ proposedTeeTime: '2026-12-26T07:10', partnerNote: '  ' }, requested, now, VN)).toEqual({
      errors: {},
      body: { proposedTeeTime: '2026-12-26T07:10:00+07:00' },
    });
    expect(validatePropose({ proposedTeeTime: '2026-12-26T07:10', partnerNote: ' Khung 06:30 đã kín ' }, requested, now, VN).body).toEqual({
      proposedTeeTime: '2026-12-26T07:10:00+07:00',
      partnerNote: 'Khung 06:30 đã kín',
    });
  });

  it('giờ mới bắt buộc, hợp lệ, khác giờ yêu cầu và ở tương lai', () => {
    expect(validatePropose({ proposedTeeTime: '2026-12-26T07:10', partnerNote: '' }, requested, now, 'Asia/Seoul').body).toEqual({
      proposedTeeTime: '2026-12-26T07:10:00+09:00',
    });
    const v = (proposedTeeTime: string) => validatePropose({ proposedTeeTime, partnerNote: '' }, requested, now, VN).errors;
    expect(v('')).toEqual({ proposedTeeTime: 'required' });
    expect(v('26/12/2026 07:10')).toEqual({ proposedTeeTime: 'invalid' });
    expect(v('2026-12-26T06:30')).toEqual({ proposedTeeTime: 'sameTime' });
    expect(v('2026-12-19T10:00')).toEqual({ proposedTeeTime: 'past' });
    expect(v('2026-12-18T07:00')).toEqual({ proposedTeeTime: 'past' });
  });

  it('ghi chú tối đa 300 ký tự', () => {
    const r = validatePropose({ proposedTeeTime: '2026-12-26T07:10', partnerNote: 'a'.repeat(PARTNER_NOTE_MAX + 1) }, requested, now, VN);
    expect(r).toEqual({ errors: { partnerNote: 'tooLong' }, body: null });
  });
});

describe('validateRevoke', () => {
  it('lý do bắt buộc, tối đa 300 ký tự, bỏ khoảng trắng hai đầu', () => {
    expect(validateRevoke('  ')).toEqual({ errors: { reason: 'required' }, body: null });
    expect(validateRevoke('a'.repeat(REASON_MAX + 1))).toEqual({ errors: { reason: 'tooLong' }, body: null });
    expect(validateRevoke(' Sân đóng đột xuất ')).toEqual({ errors: {}, body: { reason: 'Sân đóng đột xuất' } });
  });
});
