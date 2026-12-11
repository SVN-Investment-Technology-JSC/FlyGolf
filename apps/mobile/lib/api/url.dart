final _absolute = RegExp(r'^https?://', caseSensitive: false);
final _origin = RegExp(r'^(https?://[^/]+)', caseSensitive: false);

/// Ghép host của API vào đường dẫn tương đối API trả về, ví dụ `avatarUrl` = `/api/v1/uploads/avatars/x.png`.
/// URL tuyệt đối (sau này ảnh nằm ở S3/R2) giữ nguyên.
String? assetUrl(String? path, String apiUrl) {
  if (path == null || path.isEmpty) return null;
  if (_absolute.hasMatch(path)) return path;
  final origin = _origin.firstMatch(apiUrl)?[1];
  if (origin == null) return path;
  return '$origin${path.startsWith('/') ? '' : '/'}$path';
}
