import 'dart:async';

import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../api/api_error.dart';
import '../api/generated/fly_golf_api.dart';
import '../api/token_store.dart';
import '../app/providers.dart';
import '../push/push.dart';
import 'status.dart';

class SessionState {
  const SessionState({this.loading = true, this.me, this.bootError});

  final bool loading;
  final Me? me;

  /// Error at app start when `GET /me` fails (offline): shows an error screen with a retry button.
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
        // Token no longer usable: clear it and go to sign-in.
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

  /// Saves the tokens after `POST /auth/otp/verify`, then reads `GET /me` (with `profile`).
  Future<void> signIn(AuthSession session) async {
    final tokens = session.tokens;
    if (tokens == null) throw const ApiError(500, 'INTERNAL_ERROR');
    await _tokens.set(StoredTokens.from(tokens, DateTime.now()));
    try {
      state = SessionState(loading: false, me: await _me());
    } catch (_) {
      // Could not read the profile: drop the session just saved so the app is not stuck half signed in.
      await _tokens.clear();
      rethrow;
    }
  }

  /// Reloads `GET /me`, for example after saving the profile.
  Future<void> refreshMe() async {
    state = SessionState(loading: false, me: await _me());
  }

  Future<void> signOut() async {
    // While the session is still valid: stop pushes for this account on this phone.
    await ref.read(pushDeviceProvider.notifier).revoke();
    // Sign-out is idempotent on the server (204); when offline the device session is still cleared.
    try {
      await ref.read(apiClientProvider).call((api) => api.auth.logout());
    } on ApiError catch (_) {}
    await _tokens.clear();
    state = const SessionState(loading: false);
  }
}
