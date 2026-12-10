import 'package:dio/dio.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:flygolf/api/api_client.dart';
import 'package:flygolf/api/api_error.dart';
import 'package:flygolf/api/generated/fly_golf_api.dart';
import 'package:flygolf/api/token_store.dart';
import 'package:flygolf/app/providers.dart';
import 'package:flygolf/auth/session.dart';
import 'package:flygolf/auth/status.dart';
import 'package:flygolf/storage/key_value_store.dart';

import '../support/fake_adapter.dart';

const meNoProfile = {
  'id': '00000000-0000-4000-8000-000000000001',
  'displayName': 'An',
  'avatarUrl': null,
  'roles': ['golfer'],
  'profile': null,
};

({ProviderContainer container, TokenStore tokens, FakeAdapter adapter}) make(
  Handler handler,
) {
  final kv = MemoryKeyValueStore();
  final tokens = TokenStore(kv);
  final adapter = FakeAdapter(handler);
  final container = ProviderContainer(
    overrides: [
      keyValueStoreProvider.overrideWithValue(kv),
      apiClientProvider.overrideWith(
        (ref) => ApiClient(
          baseUrl: 'http://api.test/api/v1',
          store: ref.watch(tokenStoreProvider),
          adapter: adapter,
        ),
      ),
    ],
  );
  addTearDown(container.dispose);
  return (container: container, tokens: tokens, adapter: adapter);
}

Future<SessionState> settled(ProviderContainer c) async {
  while (c.read(sessionProvider).loading) {
    await Future<void>.delayed(Duration.zero);
  }
  return c.read(sessionProvider);
}

const stored = StoredTokens(
  accessToken: 'A',
  refreshToken: 'R1',
  accessExpiresAt: 0,
);

void main() {
  test('không có token: chưa đăng nhập, không gọi API', () async {
    final m = make((o) async => fail('không được gọi ${o.path}'));
    expect(m.container.read(sessionProvider).status, SessionStatus.loading);
    expect((await settled(m.container)).status, SessionStatus.signedOut);
  });

  test(
    'có token: đọc /me, golfer chưa có hồ sơ vào màn hồ sơ lần đầu',
    () async {
      final m = make((o) async => (200, meNoProfile));
      await m.tokens.set(stored);
      final s = await settled(m.container);
      expect(s.status, SessionStatus.onboarding);
      expect(s.me?.displayName, 'An');
    },
  );

  test('mất mạng lúc mở app: giữ token, báo lỗi để thử lại', () async {
    final m = make(
      (o) async => throw DioException.connectionError(
        requestOptions: o,
        reason: 'offline',
      ),
    );
    await m.tokens.set(stored);
    final s = await settled(m.container);
    expect(s.bootError?.code, ApiError.network);
    expect(await m.tokens.get(), isNotNull);
  });

  test('token bị từ chối lúc mở app: xoá và về đăng nhập', () async {
    final m = make(
      (o) async => (401, {'code': 'UNAUTHENTICATED', 'message': ''}),
    );
    await m.tokens.set(stored);
    expect((await settled(m.container)).status, SessionStatus.signedOut);
    expect(await m.tokens.get(), isNull);
  });

  test(
    'đăng nhập lưu token rồi đọc /me; đăng xuất xoá token dù mạng lỗi',
    () async {
      var offline = false;
      final m = make((o) async {
        if (offline) {
          throw DioException.connectionError(requestOptions: o, reason: 'x');
        }
        return (200, meNoProfile);
      });
      await settled(m.container);
      await m.container
          .read(sessionProvider.notifier)
          .signIn(
            AuthSession.fromJson({
              'user': meNoProfile,
              'tokens': {
                'accessToken': 'A',
                'refreshToken': 'R1',
                'expiresInSeconds': 1800,
              },
            }),
          );
      expect(
        m.container.read(sessionProvider).status,
        SessionStatus.onboarding,
      );
      expect((await m.tokens.get())?.accessToken, 'A');

      offline = true;
      await m.container.read(sessionProvider.notifier).signOut();
      expect(m.container.read(sessionProvider).status, SessionStatus.signedOut);
      expect(await m.tokens.get(), isNull);
    },
  );
}
