import { describe, expect, it } from 'vitest';

import { NOTICE_MESSAGE_MAX, NOTICE_TITLE_MAX, STATUS_NOTE_MAX, validateNotice, validateStatus } from './validation';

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
  it('hợp lệ: giờ đọc theo giờ Việt Nam, kết thúc trống gửi null', () => {
    expect(validateNotice(base)).toEqual({
      errors: {},
      body: { title: 'Bảo trì tưới', message: 'Đóng 9 hố sau', startsAt: '2026-12-20T07:30:00+07:00', endsAt: null },
    });
  });

  it('thiếu tiêu đề, nội dung, giờ bắt đầu', () => {
    expect(validateNotice({ title: ' ', message: '', startsAt: '', endsAt: '' })).toEqual({
      errors: { title: 'required', message: 'required', startsAt: 'required' },
      body: null,
    });
  });

  it('giới hạn độ dài tiêu đề 150 và nội dung 1000', () => {
    expect(validateNotice({ ...base, title: 'a'.repeat(NOTICE_TITLE_MAX) }).errors).toEqual({});
    expect(validateNotice({ ...base, title: 'a'.repeat(NOTICE_TITLE_MAX + 1) }).errors).toEqual({ title: 'tooLong' });
    expect(validateNotice({ ...base, message: 'a'.repeat(NOTICE_MESSAGE_MAX + 1) }).errors).toEqual({ message: 'tooLong' });
  });

  it('kết thúc trước bắt đầu bị chặn, bằng bắt đầu thì được', () => {
    expect(validateNotice({ ...base, endsAt: '2026-12-20T07:29' }).errors).toEqual({ endsAt: 'endBeforeStart' });
    expect(validateNotice({ ...base, endsAt: '2026-12-20T07:30' }).body?.endsAt).toBe('2026-12-20T07:30:00+07:00');
    expect(validateNotice({ ...base, endsAt: '2026-12-21T17:00' }).errors).toEqual({});
  });

  it('giờ sai định dạng', () => {
    expect(validateNotice({ ...base, startsAt: '20/12/2026', endsAt: 'x' }).errors).toEqual({
      startsAt: 'invalid',
      endsAt: 'invalid',
    });
  });
});
