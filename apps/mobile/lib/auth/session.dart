import 'dart:async';

import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../api/api_error.dart';
import '../api/generated/fly_golf_api.dart';
import '../api/token_store.dart';
import '../app/providers.dart';
import 'status.dart';

class SessionState {
  const SessionState({this.loading = true, this.me, this.bootError});

  final bool loading;
  final Me? me;

  /// Lỗi lúc mở app khi không gọi được `GET /me` (mất mạng): hiện màn lỗi có nút thử lại.
  final ApiError? bootError;

  SessionStatus get status => loading ? SessionStatus.loading : statusOf(me);
}

final sessionProvider = NotifierProvider<SessionController, SessionState>(
  SessionController.new,
);

class SessionController extends Notifier<SessionState> {
  @override
  SessionState build() {
    ref.read(apiClientProvider).onSessionExpired = () {
      state = const SessionState(loading: false);
    };
    scheduleMicrotask(_boot);
    return const SessionState();
  }

  TokenStore get _tokens => ref.read(tokenStoreProvider);

  Future<Me> _me() =>
      ref.read(apiClientProvider).call((api) => api.auth.getMe());

  Future<void> _boot() async {
    try {
      if (await _tokens.get() == null) {
        state = const SessionState(loading: false);
        return;
      }
      state = SessionState(loading: false, me: await _me());
    } on ApiError catch (e) {
      if (e.code != ApiError.network && e.status < 500) {
        // Token không còn dùng được: xoá và về đăng nhập.
        await _tokens.clear();
        state = const SessionState(loading: false);
      } else {
        state = SessionState(loading: false, bootError: e);
      }
    }
  }

  Future<void> retryBoot() {
    state = const SessionState();
    return _boot();
  }

  /// Lưu token sau `POST /auth/otp/verify`, rồi đọc `GET /me` (có `profile`).
  Future<void> signIn(AuthSession session) async {
    final tokens = session.tokens;
    if (tokens == null) throw const ApiError(500, 'INTERNAL_ERROR');
    await _tokens.set(StoredTokens.from(tokens, DateTime.now()));
    try {
      state = SessionState(loading: false, me: await _me());
    } catch (_) {
      // Không đọc được hồ sơ: bỏ phiên vừa lưu để không kẹt ở trạng thái nửa đăng nhập.
      await _tokens.clear();
      rethrow;
    }
  }

  /// Đọc lại `GET /me`, ví dụ sau khi lưu hồ sơ.
  Future<void> refreshMe() async {
    state = SessionState(loading: false, me: await _me());
  }

  Future<void> signOut() async {
    // Đăng xuất idempotent ở server (204); mất mạng vẫn xoá phiên trên máy.
    try {
      await ref.read(apiClientProvider).call((api) => api.auth.logout());
    } on ApiError catch (_) {}
    await _tokens.clear();
    state = const SessionState(loading: false);
  }
}
