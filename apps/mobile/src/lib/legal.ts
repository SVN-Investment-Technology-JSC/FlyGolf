// Điều khoản và chính sách riêng tư TẠM cho T07, nội dung ở i18n/locales/*.json (`legal.*`).
// PO giao văn bản thật ngày 18/12 (PO-7); khi đó thay nội dung và tăng TERMS_VERSION.
// API ghi phiên bản đã đồng ý vào bảng consents (FR-03).
export const TERMS_VERSION = '1';

export type LegalDocKey = 'terms' | 'privacy';

export type LegalSection = { heading: string; body: string };

export function isLegalDocKey(v: unknown): v is LegalDocKey {
  return v === 'terms' || v === 'privacy';
}
