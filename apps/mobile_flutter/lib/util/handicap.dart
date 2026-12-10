// Handicap tự khai (FR-02): 0–54, tối đa một chữ số thập phân, khớp kiểm tra của PATCH /me/profile.

/// Mã lỗi, dịch bằng `validation.handicap.<code>` (cùng mã với lỗi trường `handicap` của API).
enum HandicapError {
  notNumber('NOT_NUMBER'),
  precision('PRECISION'),
  range('RANGE');

  const HandicapError(this.code);
  final String code;
}

sealed class HandicapResult {
  const HandicapResult();
}

final class HandicapOk extends HandicapResult {
  const HandicapOk(this.value);

  /// `null`: ô trống, không khai.
  final double? value;
}

final class HandicapInvalid extends HandicapResult {
  const HandicapInvalid(this.error);
  final HandicapError error;
}

final _number = RegExp(r'^\d+(\.\d+)?$');
final _oneDecimal = RegExp(r'^\d+(\.\d)?$');

/// Ô trống là không khai. Nhận cả dấu phẩy thập phân (`18,5`).
HandicapResult parseHandicap(String text) {
  final t = text.trim().replaceFirst(',', '.');
  if (t.isEmpty) return const HandicapOk(null);
  final HandicapError? error;
  if (!_number.hasMatch(t)) {
    error = HandicapError.notNumber;
  } else if (!_oneDecimal.hasMatch(t)) {
    error = HandicapError.precision;
  } else {
    final value = double.parse(t);
    error = value < 0 || value > 54 ? HandicapError.range : null;
    if (error == null) return HandicapOk(value);
  }
  return HandicapInvalid(error);
}
