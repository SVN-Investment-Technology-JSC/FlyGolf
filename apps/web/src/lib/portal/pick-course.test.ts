import { describe, expect, it } from 'vitest';

import { pickCourse } from './pick-course';

const a = { id: 'a', name: 'Sân A' };
const b = { id: 'b', name: 'Sân B' };

describe('pickCourse', () => {
  it('chọn sân theo cookie nếu còn quyền', () => {
    expect(pickCourse([a, b], undefined)).toBe(a);
    expect(pickCourse([a, b], 'b')).toBe(b);
  });

  it('bỏ qua cookie trỏ tới sân không được cấp quyền', () => {
    expect(pickCourse([a, b], 'other')).toBe(a);
  });

  it('không có sân thì trả null', () => {
    expect(pickCourse([], 'a')).toBeNull();
  });
});
