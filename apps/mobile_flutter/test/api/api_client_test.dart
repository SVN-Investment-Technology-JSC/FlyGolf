import 'dart:convert';
import 'dart:typed_data';

import 'package:dio/dio.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:flygolf/api/api_client.dart';
import 'package:flygolf/api/api_error.dart';
import 'package:flygolf/api/generated/fly_golf_api.dart';
import 'package:flygolf/api/token_store.dart';
import 'package:flygolf/storage/key_value_store.dart';

typedef Handler = Future<(int, Object?)> Function(RequestOptions o);

/// Thay mạng thật: trả phản hồi theo từng request và ghi lại các request đã gửi.
class FakeAdapter implements HttpClientAdapter {
  FakeAdapter(this.handler);

  final Handler handler;
  final List<RequestOptions> requests = [];

  @override
  Future<ResponseBody> fetch(
    RequestOptions options,
    Stream<Uint8List>? requestStream,
    Future<void>? cancelFuture,
  ) async {
    requests.add(options);
    final (status, body) = await handler(options);
    return ResponseBody.fromString(
      body == null ? '' : jsonEncode(body),
      status,
      headers: {
        Headers.contentTypeHeader: [Headers.jsonContentType],
      },
    );
  }

  @override
  void close({bool force = false}) {}
}

const meJson = {
  'id': '00000000-0000-4000-8000-000000000001',
  'displayName': 'An',
  'avatarUrl': null,
  'roles': ['golfer'],
  'profile': null,
};

Map<String, Object?> session(String access, String refresh) => {
  'user': meJson,
  'isNewUser': false,
  'tokens': {
    'accessToken': access,
    'refreshToken': refresh,
    'expiresInSeconds': 1800,
  },
};

String? bearer(RequestOptions o) => o.headers['Authorization'] as String?;

Future<(ApiClient, TokenStore, FakeAdapter)> setup(Handler handler) async {
  final store = TokenStore(MemoryKeyValueStore());
  await store.set(
    const StoredTokens(
      accessToken: 'A',
      refreshToken: 'R1',
      accessExpiresAt: 0,
    ),
  );
  final adapter = FakeAdapter(handler);
  final client = ApiClient(
    baseUrl: 'http://api.test/api/v1',
    store: store,
    adapter: adapter,
  );
  return (client, store, adapter);
}

void main() {
  test(
    'gửi Bearer cho endpoint cần đăng nhập, không gửi cho đăng nhập OTP',
    () async {
      final (client, _, adapter) = await setup((o) async {
        if (o.path == '/auth/otp/request') {
          return (200, {'expiresInSeconds': 300, 'resendAfterSeconds': 60});
        }
        return (200, meJson);
      });
      await client.call((api) => api.auth.getMe());
      await client.call(
        (api) => api.auth.requestOtp(
          body: const RequestOtpRequest(phone: '0912345678'),
        ),
      );
      expect(bearer(adapter.requests[0]), 'Bearer A');
      expect(bearer(adapter.requests[1]), isNull);
    },
  );

  test(
    '3 request cùng gặp 401 chỉ làm mới một lần rồi gọi lại (BE-05)',
    () async {
      var refreshes = 0;
      final (client, store, adapter) = await setup((o) async {
        if (o.path == '/auth/refresh') {
          refreshes++;
          expect((o.data as Map)['refreshToken'], 'R1');
          await Future<void>.delayed(const Duration(milliseconds: 20));
          return (200, session('B', 'R2'));
        }
        return bearer(o) == 'Bearer B' ? (200, meJson) : (401, null);
      });

      final results = await Future.wait([
        for (var i = 0; i < 3; i++) client.call((api) => api.auth.getMe()),
      ]);

      expect(results.map((m) => m.displayName), ['An', 'An', 'An']);
      expect(refreshes, 1);
      expect((await store.get())!.accessToken, 'B');
      expect((await store.get())!.refreshToken, 'R2');
      expect(adapter.requests.where((o) => o.path == '/me').length, 6);
    },
  );

  test('refresh bị từ chối thì xoá token, báo hết phiên, trả UNAUTHENTICATED (BE-06)', () async {
    var expired = 0;
    final (client, store, _) = await setup((o) async {
      if (o.path == '/auth/refresh')
        return (401, {'code': 'UNAUTHENTICATED', 'message': ''});
      return (401, {'code': 'UNAUTHENTICATED', 'message': 'Hết phiên'});
    });
    client.onSessionExpired = () => expired++;

    await expectLater(
      client.call((api) => api.auth.getMe()),
      throwsA(
        isA<ApiError>()
            .having((e) => e.status, 'status', 401)
            .having((e) => e.code, 'code', 'UNAUTHENTICATED'),
      ),
    );
    expect(await store.get(), isNull);
    expect(expired, 1);
  });

  test('không có phản hồi thì là lỗi mạng', () async {
    final (client, _, _) = await setup(
      (o) async => throw DioException.connectionError(
        requestOptions: o,
        reason: 'offline',
      ),
    );
    await expectLater(
      client.call((api) => api.auth.getMe()),
      throwsA(isA<ApiError>().having((e) => e.code, 'code', ApiError.network)),
    );
  });

  test('lỗi theo định dạng API giữ code và lỗi trường', () async {
    final (client, _, _) = await setup(
      (o) async => (
        422,
        {
          'code': 'VALIDATION_FAILED',
          'message': 'Dữ liệu không hợp lệ.',
          'details': {
            'fields': [
              {'field': 'code', 'code': 'EXPIRED', 'message': 'Hết hạn'},
            ],
          },
        },
      ),
    );
    await expectLater(
      client.call(
        (api) => api.auth.verifyOtp(
          body: const VerifyOtpRequest(
            phone: '+84912345678',
            code: '000000',
            client: VerifyOtpRequestClient.mobile,
          ),
        ),
      ),
      throwsA(
        isA<ApiError>()
            .having((e) => e.status, 'status', 422)
            .having((e) => e.fieldError('code')?.code, 'field code', 'EXPIRED'),
      ),
    );
  });
}
