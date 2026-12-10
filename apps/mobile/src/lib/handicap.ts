// Handicap tự khai (FR-02): 0–54, tối đa một chữ số thập phân, khớp kiểm tra của PATCH /me/profile.

/** Mã lỗi, dịch bằng `validation.handicap.<code>` (cùng mã với lỗi trường `handicap` của API). */
export type HandicapError = 'NOT_NUMBER' | 'PRECISION' | 'RANGE';

export type HandicapResult = { ok: true; value: number | null } | { ok: false; error: HandicapError };

/** Ô trống là không khai (`null`). Nhận cả dấu phẩy thập phân (`18,5`). */
export function parseHandicap(text: string): HandicapResult {
  const t = text.trim().replace(',', '.');
  if (t === '') return { ok: true, value: null };
  if (!/^\d+(\.\d+)?$/.test(t)) return { ok: false, error: 'NOT_NUMBER' };
  if (!/^\d+(\.\d)?$/.test(t)) return { ok: false, error: 'PRECISION' };
  const value = Number(t);
  if (value < 0 || value > 54) return { ok: false, error: 'RANGE' };
  return { ok: true, value };
}
