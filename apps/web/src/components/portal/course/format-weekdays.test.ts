import { describe, expect, it } from 'vitest';

import en from '../../../../messages/en.json';
import vi from '../../../../messages/vi.json';
import { formatWeekdays, formatWindow, type WeekdayKey } from './format-weekdays';

const tVi = (k: WeekdayKey) => vi.portal.course.weekdays[k];
const tEn = (k: WeekdayKey) => en.portal.course.weekdays[k];

describe('formatWeekdays', () => {
  it('gộp các ngày liên tiếp từ 3 ngày trở lên thành khoảng', () => {
    expect(formatWeekdays([1, 2, 3, 4, 5], tVi)).toBe('T2–T6');
    expect(formatWeekdays([1, 2, 3, 4, 5], tEn)).toBe('Mon–Fri');
    expect(formatWeekdays([1, 2, 3, 4, 5, 6, 7], tVi)).toBe('T2–CN');
  });

  it('hai ngày liên tiếp liệt kê, không gộp', () => {
    expect(formatWeekdays([6, 7], tVi)).toBe('T7, CN');
    expect(formatWeekdays([6, 7], tEn)).toBe('Sat, Sun');
  });

  it('các ngày rời nhau liệt kê từng ngày', () => {
    expect(formatWeekdays([1, 3, 5], tVi)).toBe('T2, T4, T6');
    expect(formatWeekdays([1, 3, 5], tEn)).toBe('Mon, Wed, Fri');
  });

  it('đầu vào không theo thứ tự, trùng lặp hoặc ngoài 1..7 vẫn đúng', () => {
    expect(formatWeekdays([5, 3, 1, 4, 2], tEn)).toBe('Mon–Fri');
    expect(formatWeekdays([7, 6, 6, 0, 8], tVi)).toBe('T7, CN');
    expect(formatWeekdays([7, 1, 2, 3, 5], tEn)).toBe('Mon–Wed, Fri, Sun');
  });

  it('danh sách rỗng trả chuỗi rỗng', () => {
    expect(formatWeekdays([], tEn)).toBe('');
  });
});

describe('formatWindow', () => {
  it('một dòng mỗi khung giờ', () => {
    expect(formatWindow({ weekdays: [1, 2, 3, 4, 5], opensAt: '06:00', closesAt: '18:00' }, tVi)).toBe('T2–T6 · 06:00–18:00');
    expect(formatWindow({ weekdays: [6, 7], opensAt: '05:30', closesAt: '19:00' }, tEn)).toBe('Sat, Sun · 05:30–19:00');
  });
});
