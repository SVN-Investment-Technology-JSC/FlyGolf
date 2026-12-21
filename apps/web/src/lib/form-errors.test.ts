import { describe, expect, it } from 'vitest';

import type { ErrorTranslator } from './api-error';
import { splitApiError } from './form-errors';

const keys: Record<string, string> = {
  'code.VALIDATION_FAILED': 'Kiểm tra lại các ô',
  'code.ALREADY_REQUESTED': 'Đã gửi rồi',
  'field.positionAtCourse.INVALID_LENGTH': 'Vai trò tối đa 120 ký tự',
  unknown: 'Lỗi',
};
const t = Object.assign((k: string) => keys[k] ?? k, { has: (k: string) => k in keys }) as ErrorTranslator;

describe('splitApiError', () => {
  it('gắn lỗi vào đúng ô', () => {
    const r = splitApiError(t, 'vi', 422, {
      code: 'VALIDATION_FAILED',
      details: { fields: [{ field: 'positionAtCourse', code: 'INVALID_LENGTH' }] },
    }, ['courseId', 'positionAtCourse']);
    expect(r.fields).toEqual({ positionAtCourse: 'Vai trò tối đa 120 ký tự' });
    expect(r.form).toBeNull();
  });

  it('ô không hiện trên form thì báo ở đầu form', () => {
    const r = splitApiError(t, 'vi', 422, {
      code: 'VALIDATION_FAILED',
      details: { fields: [{ field: 'other', code: 'INVALID', message: 'Sai' }] },
    }, ['courseId']);
    expect(r.fields).toEqual({});
    expect(r.form).toBe('Sai');
  });

  it('lỗi không theo ô', () => {
    const r = splitApiError(t, 'vi', 409, { code: 'ALREADY_REQUESTED' }, ['courseId']);
    expect(r).toEqual({ fields: {}, form: 'Đã gửi rồi' });
  });
});
