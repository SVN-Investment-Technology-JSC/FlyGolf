// Vietnamese mobile number: 9 digits after the country code, starting with 3, 5, 7, 8 or 9.
// The API is still the main place for normalization; the app only checks to enable the button and for display.

final _mobile = RegExp(r'^[35789]\d{8}$');
final _separators = RegExp(r'[\s.\-()]');

/// Normalizes to E.164 (`+84912345678`). Returns `null` for an invalid format.
String? normalizePhone(String input) {
  final raw = input.replaceAll(_separators, '');
  final String national;
  if (raw.startsWith('+84')) {
    national = raw.substring(3);
  } else if (raw.startsWith('84') && raw.length == 11) {
    national = raw.substring(2);
  } else if (raw.startsWith('0')) {
    national = raw.substring(1);
  } else {
    national = raw;
  }
  return _mobile.hasMatch(national) ? '+84$national' : null;
}

/// `+84912345678` → `+84 912 345 678`.
String formatPhone(String e164) {
  final m = RegExp(r'^\+84(\d{3})(\d{3})(\d{3})$').firstMatch(e164);
  return m == null ? e164 : '+84 ${m[1]} ${m[2]} ${m[3]}';
}
