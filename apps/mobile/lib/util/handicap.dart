// Self-reported handicap (FR-02): 0–54, at most one decimal place, matches the validation of PATCH /me/profile.

/// Error code, translated via `validation.handicap.<code>` (same codes as the API `handicap` field error).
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

  /// `null`: empty field, not reported.
  final double? value;
}

final class HandicapInvalid extends HandicapResult {
  const HandicapInvalid(this.error);
  final HandicapError error;
}

final _number = RegExp(r'^\d+(\.\d+)?$');
final _oneDecimal = RegExp(r'^\d+(\.\d)?$');

/// An empty field means not reported. Also accepts a decimal comma (`18,5`).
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
