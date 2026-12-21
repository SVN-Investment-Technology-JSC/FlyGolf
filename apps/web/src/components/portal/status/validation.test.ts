import { describe, expect, it } from 'vitest';

import { NOTICE_MESSAGE_MAX, NOTICE_TITLE_MAX, STATUS_NOTE_MAX, validateNotice, validateStatus } from './validation';

const TZ = 'Asia/Ho_Chi_Minh';

describe('validateStatus', () => {
  it('Hoạt động không cần ghi chú, ghi chú trống gửi null', () => {
    expect(validateStatus('active', '   ')).toEqual({ errors: {}, body: { operatingStatus: 'active', statusNote: null } });
  });

  it('Giới hạn hoặc Đóng bắt buộc có ghi chú', () => {
    expect(validateStatus('limited', '').errors).toEqual({ statusNote: 'required' });
    expect(validateStatus('closed', '  ').errors).toEqual({ statusNote: 'required' });
    expect(validateStatus('closed', ' Bảo trì ').body).toEqual({ operatingStatus: 'closed', statusNote: 'Bảo trì' });
  });

  it('ghi chú quá 500 ký tự (sau khi bỏ khoảng trắng) bị chặn', () => {
    expect(validateStatus('active', 'a'.repeat(STATUS_NOTE_MAX)).errors).toEqual({});
    expect(validateStatus('active', ` ${'a'.repeat(STATUS_NOTE_MAX)} `).errors).toEqual({});
    expect(validateStatus('limited', 'a'.repeat(STATUS_NOTE_MAX + 1))).toEqual({ errors: { statusNote: 'tooLong' }, body: null });
  });
});

const base = { title: 'Bảo trì tưới', message: 'Đóng 9 hố sau', startsAt: '2026-12-20T07:30', endsAt: '' };

describe('validateNotice', () => {
  it('hợp lệ: giờ đọc theo múi giờ truyền vào, kết thúc trống gửi null', () => {
    expect(validateNotice(base, TZ)).toEqual({
      errors: {},
      body: { title: 'Bảo trì tưới', message: 'Đóng 9 hố sau', startsAt: '2026-12-20T07:30:00+07:00', endsAt: null },
    });
  });

  it('thiếu tiêu đề, nội dung, giờ bắt đầu', () => {
    expect(validateNotice({ title: ' ', message: '', startsAt: '', endsAt: '' }, TZ)).toEqual({
      errors: { title: 'required', message: 'required', startsAt: 'required' },
      body: null,
    });
  });

  it('giới hạn độ dài tiêu đề 150 và nội dung 1000', () => {
    expect(validateNotice({ ...base, title: 'a'.repeat(NOTICE_TITLE_MAX) }, TZ).errors).toEqual({});
    expect(validateNotice({ ...base, title: 'a'.repeat(NOTICE_TITLE_MAX + 1) }, TZ).errors).toEqual({ title: 'tooLong' });
    expect(validateNotice({ ...base, message: 'a'.repeat(NOTICE_MESSAGE_MAX + 1) }, TZ).errors).toEqual({ message: 'tooLong' });
  });

  it('kết thúc trước bắt đầu bị chặn, bằng bắt đầu thì được', () => {
    expect(validateNotice({ ...base, endsAt: '2026-12-20T07:29' }, TZ).errors).toEqual({ endsAt: 'endBeforeStart' });
    expect(validateNotice({ ...base, endsAt: '2026-12-20T07:30' }, TZ).body?.endsAt).toBe('2026-12-20T07:30:00+07:00');
    expect(validateNotice({ ...base, endsAt: '2026-12-21T17:00' }, TZ).errors).toEqual({});
  });

  it('giờ sai định dạng', () => {
    expect(validateNotice({ ...base, startsAt: '20/12/2026', endsAt: 'x' }, TZ).errors).toEqual({
      startsAt: 'invalid',
      endsAt: 'invalid',
    });
  });

  it('đọc giờ theo múi giờ người nhập', () => {
    expect(validateNotice({ title: 'a', message: 'b', startsAt: '2026-12-20T07:30', endsAt: '' }, 'Asia/Seoul').body?.startsAt).toBe(
      '2026-12-20T07:30:00+09:00',
    );
  });
});
