import { describe, expect, it } from 'vitest';

import { ApiError, messageFor, NETWORK_MESSAGE, toApiError } from './errors';

const validation = (field: string, code: string, message = 'Lỗi trường') =>
  toApiError(422, { code: 'VALIDATION_FAILED', message: 'Dữ liệu không hợp lệ.', details: { fields: [{ field, code, message }] } });

describe('messageFor (BE-03)', () => {
  it('mã OTP sai hoặc hết hạn', () => {
    expect(messageFor(validation('code', 'INVALID'))).toBe('Mã OTP không đúng.');
    expect(messageFor(validation('code', 'EXPIRED'))).toBe('Mã OTP đã hết hạn. Vui lòng gửi lại mã.');
  });

  it('lỗi trường khác dùng câu của server', () => {
    expect(messageFor(validation('handicap', 'RANGE', 'Handicap phải từ 0 đến 54.'))).toBe('Handicap phải từ 0 đến 54.');
  });

  it('quá số lần dùng câu chờ của server, thiếu thì dùng câu mặc định', () => {
    expect(messageFor(toApiError(429, { code: 'RATE_LIMITED', message: 'Bạn đã yêu cầu mã quá nhiều lần.', details: null }))).toBe(
      'Bạn đã yêu cầu mã quá nhiều lần.',
    );
    expect(messageFor(toApiError(429, null))).toBe('Bạn thao tác quá nhanh. Vui lòng thử lại sau.');
  });

  it('hết phiên, lỗi mạng, lỗi server', () => {
    expect(messageFor(toApiError(401, null))).toBe('Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.');
    expect(messageFor(new ApiError(0, 'NETWORK', ''))).toBe(NETWORK_MESSAGE);
    expect(messageFor(toApiError(503, null))).toBe('Hệ thống đang gặp sự cố. Vui lòng thử lại sau.');
  });

  it('mã chưa biết dùng message của server', () => {
    expect(messageFor(toApiError(409, { code: 'FLIGHT_FULL', message: 'Flight đã đủ người.', details: null }))).toBe(
      'Flight đã đủ người.',
    );
  });

  it('lỗi không phải ApiError', () => {
    expect(messageFor(new Error('x'))).toBe('Có lỗi xảy ra. Vui lòng thử lại.');
  });
});
