/// What a new user entered on the Create account screen, kept in memory (not saved to the device).
///
/// The OTP lives 5 minutes: if it expires on this screen, go back to the OTP screen to resend it; when returning
/// to the Create account screen, the name and consent choices are still there.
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

  /// Error to show on the OTP screen, for example the code expired at the account creation step. Stores the raw error; the OTP screen translates it when shown.
  void setNotice(String phone, Object error) => _notices[phone] = error;

  Object? takeNotice(String phone) => _notices.remove(phone);
}

final signupDrafts = SignupDrafts();
