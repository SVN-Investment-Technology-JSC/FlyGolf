import { afterEach, describe, expect, it } from 'vitest';

import i18n from '../../i18n/i18n';
import { ApiError, fieldMessage, messageFor, toApiError } from './errors';

const validation = (field: string, code: string, message = 'Lỗi trường') =>
  toApiError(422, { code: 'VALIDATION_FAILED', message: 'Dữ liệu không hợp lệ.', details: { fields: [{ field, code, message }] } });

afterEach(() => i18n.changeLanguage('vi'));

describe('messageFor, tiếng Việt (BE-05)', () => {
  it('mã OTP sai hoặc hết hạn', () => {
    expect(messageFor(validation('code', 'INVALID'))).toBe('Mã OTP không đúng.');
    expect(messageFor(validation('code', 'EXPIRED'))).toBe('Mã OTP đã hết hạn. Vui lòng gửi lại mã.');
  });

  it('lỗi trường dịch theo field và code; trường chưa có khoá dùng câu của server', () => {
    expect(messageFor(validation('handicap', 'RANGE', 'x'))).toBe('Handicap phải từ 0 đến 54.');
    expect(fieldMessage({ field: 'capacity', code: 'MAX', message: 'Tối đa 4 người' })).toBe('Tối đa 4 người');
  });

  it('quá số lần: theo ngữ cảnh; không có ngữ cảnh thì câu của server, thiếu thì câu mặc định', () => {
    const limited = toApiError(429, { code: 'RATE_LIMITED', message: 'Bạn đã gửi quá nhiều yêu cầu xin vào.', details: null });
    expect(messageFor(limited, 'otpRequest')).toBe('Bạn đã yêu cầu mã quá nhiều lần. Vui lòng thử lại sau.');
    expect(messageFor(limited, 'otpVerify')).toBe('Bạn đã nhập sai quá nhiều lần. Vui lòng yêu cầu mã mới.');
    expect(messageFor(limited)).toBe('Bạn đã gửi quá nhiều yêu cầu xin vào.');
    expect(messageFor(toApiError(429, null))).toBe('Bạn thao tác quá nhanh. Vui lòng thử lại sau.');
  });

  it('hết phiên, lỗi mạng, lỗi server, mã đã biết', () => {
    expect(messageFor(toApiError(401, null))).toBe('Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.');
    expect(messageFor(new ApiError(0, 'NETWORK', ''))).toBe('Không kết nối được. Kiểm tra mạng rồi thử lại.');
    expect(messageFor(toApiError(503, null))).toBe('Hệ thống đang gặp sự cố. Vui lòng thử lại sau.');
    expect(messageFor(toApiError(409, { code: 'FLIGHT_FULL', message: 'x', details: null }))).toBe('Flight đã đủ người.');
  });

  it('mã chưa biết dùng message của server (BE-06)', () => {
    const e = toApiError(409, { code: 'SOMETHING_NEW' as never, message: 'Câu mới của server.', details: null });
    expect(messageFor(e)).toBe('Câu mới của server.');
  });

  it('lỗi không phải ApiError', () => {
    expect(messageFor(new Error('x'))).toBe('Có lỗi xảy ra. Vui lòng thử lại.');
  });
});

describe('messageFor, tiếng Anh (BE-05, BE-06)', () => {
  it('dịch theo code, không lẫn câu tiếng Việt của server', async () => {
    await i18n.changeLanguage('en');
    expect(messageFor(validation('code', 'INVALID'))).toBe('That code is incorrect.');
    expect(messageFor(new ApiError(0, 'NETWORK', ''))).toBe("Can't connect. Check your connection and try again.");
    const limited = toApiError(429, { code: 'RATE_LIMITED', message: 'Bạn đã yêu cầu mã quá nhiều lần.', details: null });
    expect(messageFor(limited, 'otpRequest')).toBe("You've requested too many codes. Please try again later.");
    expect(messageFor(limited)).toBe("You're going too fast. Please try again later.");
    expect(messageFor(toApiError(403, { code: 'FORBIDDEN', message: 'Không có quyền.', details: null }))).toBe(
      "You don't have permission to do this.",
    );
  });

  it('mã và trường chưa biết dùng câu chung', async () => {
    await i18n.changeLanguage('en');
    const e = toApiError(409, { code: 'SOMETHING_NEW' as never, message: 'Câu mới của server.', details: null });
    expect(messageFor(e)).toBe('Something went wrong. Please try again.');
    expect(fieldMessage({ field: 'capacity', code: 'MAX', message: 'Tối đa 4 người' })).toBe(
      "Some details aren't valid. Check the fields you entered.",
    );
  });
});
