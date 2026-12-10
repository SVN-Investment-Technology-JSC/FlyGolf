/// Những gì người mới đã nhập ở màn Tạo tài khoản, giữ trong bộ nhớ (không lưu xuống máy).
///
/// Mã OTP sống 5 phút: hết hạn ở màn này thì quay về màn OTP để gửi lại mã; khi quay lại
/// màn Tạo tài khoản, tên và lựa chọn đồng ý vẫn còn.
class SignupDraft {
  const SignupDraft({this.name = '', this.terms = false, this.privacy = false});

  final String name;
  final bool terms;
  final bool privacy;
}

class SignupDrafts {
  final _drafts = <String, SignupDraft>{};
  final _notices = <String, Object>{};

  SignupDraft get(String phone) => _drafts[phone] ?? const SignupDraft();

  void set(String phone, SignupDraft draft) => _drafts[phone] = draft;

  void clear(String phone) {
    _drafts.remove(phone);
    _notices.remove(phone);
  }

  /// Lỗi cần báo ở màn OTP, ví dụ mã đã hết hạn ở bước tạo tài khoản. Lưu lỗi gốc, màn OTP dịch lúc hiện.
  void setNotice(String phone, Object error) => _notices[phone] = error;

  Object? takeNotice(String phone) => _notices.remove(phone);
}

final signupDrafts = SignupDrafts();
