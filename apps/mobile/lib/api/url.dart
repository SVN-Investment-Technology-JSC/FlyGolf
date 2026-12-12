final _absolute = RegExp(r'^https?://', caseSensitive: false);
final _origin = RegExp(r'^(https?://[^/]+)', caseSensitive: false);

/// Prepends the API host to a relative path returned by the API, for example `avatarUrl` = `/api/v1/uploads/avatars/x.png`.
/// Absolute URLs (images later live on S3/R2) stay unchanged.
String? assetUrl(String? path, String apiUrl) {
  if (path == null || path.isEmpty) return null;
  if (_absolute.hasMatch(path)) return path;
  final origin = _origin.firstMatch(apiUrl)?[1];
  if (origin == null) return path;
  return '$origin${path.startsWith('/') ? '' : '/'}$path';
}
