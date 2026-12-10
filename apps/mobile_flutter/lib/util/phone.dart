// Số di động Việt Nam: 9 chữ số sau mã nước, bắt đầu bằng 3, 5, 7, 8 hoặc 9.
// API vẫn là nơi chuẩn hoá chính; app chỉ kiểm để bật nút và hiển thị.

final _mobile = RegExp(r'^[35789]\d{8}$');
final _separators = RegExp(r'[\s.\-()]');

/// Chuẩn hoá về E.164 (`+84912345678`). Sai định dạng trả `null`.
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
