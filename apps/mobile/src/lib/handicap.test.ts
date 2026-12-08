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
    for (const input of ['54.1', '60', '-1', '18.55', 'abc', '1e2']) {
      const r = parseHandicap(input);
      expect(r.ok).toBe(false);
      if (!r.ok) expect(r.message).not.toBe('');
    }
  });
});
