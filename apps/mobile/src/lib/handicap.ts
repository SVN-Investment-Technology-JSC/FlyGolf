// Handicap tự khai (FR-02): 0–54, tối đa một chữ số thập phân, khớp kiểm tra của PATCH /me/profile.

export type HandicapResult = { ok: true; value: number | null } | { ok: false; message: string };

/** Ô trống là không khai (`null`). Nhận cả dấu phẩy thập phân (`18,5`). */
export function parseHandicap(text: string): HandicapResult {
  const t = text.trim().replace(',', '.');
  if (t === '') return { ok: true, value: null };
  if (!/^\d+(\.\d+)?$/.test(t)) return { ok: false, message: 'Handicap phải là số, ví dụ 18 hoặc 18.5.' };
  if (!/^\d+(\.\d)?$/.test(t)) return { ok: false, message: 'Handicap chỉ có tối đa 1 chữ số thập phân.' };
  const value = Number(t);
  if (value < 0 || value > 54) return { ok: false, message: 'Handicap phải từ 0 đến 54.' };
  return { ok: true, value };
}
