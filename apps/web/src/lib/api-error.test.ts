import { describe, expect, it } from 'vitest';

import en from '../../messages/en.json';
import vi from '../../messages/vi.json';
import { apiErrorMessage, type ErrorTranslator } from './api-error';

/** Minimal translator that reads the language file directly, enough for `t(key)` and `t.has(key)`. */
function translator(messages: { errors: object }): ErrorTranslator {
  const get = (key: string) =>
    key.split('.').reduce<unknown>((node, k) => (node && typeof node === 'object' ? (node as Record<string, unknown>)[k] : undefined), messages.errors);
  const t = ((key: string) => {
    const v = get(key);
    if (typeof v !== 'string') throw new Error(`missing ${key}`);
    return v;
  }) as ErrorTranslator;
  t.has = (key) => typeof get(key) === 'string';
  return t;
}

const tvi = translator(vi);
const ten = translator(en);
const validation = (field: string, code: string, message = 'Câu của server') => ({
  code: 'VALIDATION_FAILED',
  message: 'Dữ liệu không hợp lệ.',
  details: { fields: [{ field, code, message }] },
});

describe('apiErrorMessage (UI-17)', () => {
  it('mã OTP sai: dịch theo field và code ở cả hai ngôn ngữ', () => {
    expect(apiErrorMessage(tvi, 'vi', 422, validation('code', 'INVALID'), 'otpVerify')).toBe('Mã OTP không đúng.');
    expect(apiErrorMessage(ten, 'en', 422, validation('code', 'INVALID'), 'otpVerify')).toBe('That code is incorrect.');
  });

  it('quá số lần theo ngữ cảnh; không có body vẫn suy ra từ HTTP 429', () => {
    expect(apiErrorMessage(ten, 'en', 429, null, 'otpRequest')).toBe("You've requested too many codes. Please try again later.");
    expect(apiErrorMessage(tvi, 'vi', 429, { code: 'RATE_LIMITED', message: 'x' }, 'otpVerify')).toBe(
      'Bạn đã nhập sai quá nhiều lần. Vui lòng yêu cầu mã mới.',
    );
  });

  it('mất mạng và lỗi server', () => {
    expect(apiErrorMessage(tvi, 'vi', 0, null)).toBe('Không kết nối được. Kiểm tra mạng rồi thử lại.');
    expect(apiErrorMessage(ten, 'en', 502, null)).toBe('The system is having problems. Please try again later.');
  });

  it('mã chưa biết: tiếng Việt dùng câu của server, tiếng Anh dùng câu chung', () => {
    const body = { code: 'SOMETHING_NEW', message: 'Câu mới của server.' };
    expect(apiErrorMessage(tvi, 'vi', 409, body)).toBe('Câu mới của server.');
    expect(apiErrorMessage(ten, 'en', 409, body)).toBe('Something went wrong. Please try again.');
    expect(apiErrorMessage(ten, 'en', 422, validation('capacity', 'MAX'))).toBe(
      "Some details aren't valid. Check the fields you entered.",
    );
  });
});
