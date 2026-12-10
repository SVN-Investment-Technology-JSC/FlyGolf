import 'dart:io' show Platform;

const _fromEnv = String.fromEnvironment('API_URL');

/// Gốc API, có `/api/v1`. Đặt bằng `--dart-define=API_URL=...`.
///
/// Không đặt thì dùng gateway local (`pnpm dev`, cổng 8080): Android emulator gọi máy chủ qua 10.0.2.2.
/// Điện thoại thật cần đặt IP LAN của máy chạy API.
String resolveApiUrl({String fromEnv = _fromEnv, bool? isAndroid}) {
  final value = fromEnv.trim();
  if (value.isNotEmpty) return value.replaceFirst(RegExp(r'/$'), '');
  return (isAndroid ?? Platform.isAndroid)
      ? 'http://10.0.2.2:8080/api/v1'
      : 'http://localhost:8080/api/v1';
}
