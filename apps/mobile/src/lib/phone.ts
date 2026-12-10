// Số di động Việt Nam: 9 chữ số sau mã nước, bắt đầu bằng 3, 5, 7, 8 hoặc 9.
// API vẫn là nơi chuẩn hoá chính (POST /auth/otp/request nhận `0…` hoặc `+84…`);
// app chỉ kiểm để bật nút và hiển thị.

const MOBILE = /^[35789]\d{8}$/;

/** Chuẩn hoá về E.164 (`+84912345678`). Sai định dạng trả `null`. */
export function normalizePhone(input: string): string | null {
  const raw = input.replace(/[\s.\-()]/g, '');
  let national: string;
  if (raw.startsWith('+84')) national = raw.slice(3);
  else if (raw.startsWith('84') && raw.length === 11) national = raw.slice(2);
  else if (raw.startsWith('0')) national = raw.slice(1);
  else national = raw;
  return MOBILE.test(national) ? `+84${national}` : null;
}

/** `+84912345678` → `+84 912 345 678`. */
export function formatPhone(e164: string): string {
  const m = /^\+84(\d{3})(\d{3})(\d{3})$/.exec(e164);
  return m ? `+84 ${m[1]} ${m[2]} ${m[3]}` : e164;
}
