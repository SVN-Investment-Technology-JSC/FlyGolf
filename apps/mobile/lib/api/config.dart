import 'dart:io' show Platform;

const _fromEnv = String.fromEnvironment('API_URL');

/// API base URL, including `/api/v1`. Set with `--dart-define=API_URL=...`.
///
/// If unset, uses the local gateway (`pnpm dev`, port 8080): the Android emulator reaches the host through 10.0.2.2.
/// A real phone needs the LAN IP of the machine running the API.
String resolveApiUrl({String fromEnv = _fromEnv, bool? isAndroid}) {
  final value = fromEnv.trim();
  if (value.isNotEmpty) return value.replaceFirst(RegExp(r'/$'), '');
  return (isAndroid ?? Platform.isAndroid)
      ? 'http://10.0.2.2:8080/api/v1'
      : 'http://localhost:8080/api/v1';
}
