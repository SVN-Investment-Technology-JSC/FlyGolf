import { describe, expect, it } from 'vitest';

import { parseHandicap } from './handicap';

describe('parseHandicap (BE-10)', () => {
  it('nhận số 0–54, tối đa một chữ số thập phân', () => {
    expect(parseHandicap('0')).toEqual({ ok: true, value: 0 });
    expect(parseHandicap('18.5')).toEqual({ ok: true, value: 18.5 });
    expect(parseHandicap('18,5')).toEqual({ ok: true, value: 18.5 });
    expect(parseHandicap(' 54 ')).toEqual({ ok: true, value: 54 });
  });

  it('ô trống là không khai', () => {
    expect(parseHandicap('')).toEqual({ ok: true, value: null });
    expect(parseHandicap('   ')).toEqual({ ok: true, value: null });
  });

  it('từ chối số ngoài khoảng, âm, nhiều chữ số thập phân, chữ', () => {
    expect(parseHandicap('54.1')).toEqual({ ok: false, error: 'RANGE' });
    expect(parseHandicap('60')).toEqual({ ok: false, error: 'RANGE' });
    expect(parseHandicap('-1')).toEqual({ ok: false, error: 'NOT_NUMBER' });
    expect(parseHandicap('18.55')).toEqual({ ok: false, error: 'PRECISION' });
    expect(parseHandicap('abc')).toEqual({ ok: false, error: 'NOT_NUMBER' });
    expect(parseHandicap('1e2')).toEqual({ ok: false, error: 'NOT_NUMBER' });
  });
});
