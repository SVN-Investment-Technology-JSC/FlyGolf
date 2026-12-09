// Giữ tạm (trong bộ nhớ) những gì người mới đã nhập ở màn Tạo tài khoản.
// Mã OTP sống 5 phút: hết hạn ở màn này thì quay về màn OTP để gửi lại mã; khi quay lại
// màn Tạo tài khoản, tên và lựa chọn đồng ý vẫn còn. Không lưu xuống máy.

export type SignupDraft = { name: string; terms: boolean; privacy: boolean };

const drafts = new Map<string, SignupDraft>();
const notices = new Map<string, unknown>();

export const signupDraft = {
  get(phone: string): SignupDraft {
    return drafts.get(phone) ?? { name: '', terms: false, privacy: false };
  },
  set(phone: string, draft: SignupDraft) {
    drafts.set(phone, draft);
  },
  clear(phone: string) {
    drafts.delete(phone);
    notices.delete(phone);
  },
  /** Lỗi cần báo ở màn OTP, ví dụ mã đã hết hạn ở bước tạo tài khoản. Lưu lỗi gốc, màn OTP dịch lúc hiện. */
  setNotice(phone: string, error: unknown) {
    notices.set(phone, error);
  },
  takeNotice(phone: string): unknown {
    const m = notices.get(phone) ?? null;
    notices.delete(phone);
    return m;
  },
};
