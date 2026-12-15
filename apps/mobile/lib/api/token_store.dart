import 'dart:convert';

import '../storage/key_value_store.dart';
import 'generated/auth/models/auth_tokens.dart';

/// Stored tokens. `accessExpiresAt` (epoch ms) tells when the token is about to expire; not used yet for early refresh.
class StoredTokens {
  const StoredTokens({
    required this.accessToken,
    required this.refreshToken,
    required this.accessExpiresAt,
  });

  factory StoredTokens.from(AuthTokens tokens, DateTime now) => StoredTokens(
    accessToken: tokens.accessToken,
    refreshToken: tokens.refreshToken,
    accessExpiresAt:
        now.millisecondsSinceEpoch + tokens.expiresInSeconds * 1000,
  );

  final String accessToken;
  final String refreshToken;
  final int accessExpiresAt;

  Map<String, Object> toJson() => {
    'accessToken': accessToken,
    'refreshToken': refreshToken,
    'accessExpiresAt': accessExpiresAt,
  };
}

/// Mobile tokens live in the device secure storage (0002-S2, 0006). Keys are the same as in the Expo app.
class TokenStore {
  const TokenStore(this._store);

  static const key = 'fg.session';

  final KeyValueStore _store;

  Future<StoredTokens?> get() async {
    final raw = await _store.read(key);
    if (raw == null) return null;
    try {
      final v = jsonDecode(raw);
      if (v is Map &&
          v['accessToken'] is String &&
          v['refreshToken'] is String) {
        final exp = v['accessExpiresAt'];
        return StoredTokens(
          accessToken: v['accessToken'] as String,
          refreshToken: v['refreshToken'] as String,
          accessExpiresAt: exp is num ? exp.toInt() : 0,
        );
      }
    } on FormatException {
      // Corrupt data: treat as signed out.
    }
    return null;
  }

  Future<void> set(StoredTokens tokens) =>
      _store.write(key, jsonEncode(tokens.toJson()));

  Future<void> clear() => _store.delete(key);
}
