import 'dart:async';

import 'package:dio/dio.dart';

import 'api_error.dart';
import 'generated/fly_golf_api.dart';
import 'token_store.dart';

/// No response within this time counts as a network error; image uploads get a longer wait.
const requestTimeout = Duration(seconds: 15);
const uploadTimeout = Duration(seconds: 60);

const _sentTokenKey = 'fg.sentToken';
const _retriedKey = 'fg.retried';

/// Mobile API client (conventions section 7): `Authorization: Bearer`; on 401 it calls
/// `POST /auth/refresh { refreshToken }` and retries.
///
/// Refresh tokens rotate and work only once: two requests refreshing at once make the second get 401
/// and sign the user out by mistake. So all requests that hit 401 at the same time share one refresh.
class ApiClient {
  ApiClient({
    required String baseUrl,
    required this.store,
    HttpClientAdapter? adapter,
    DateTime Function()? now,
    this.onSessionExpired,
  }) : _now = now ?? DateTime.now {
    final options = BaseOptions(
      baseUrl: baseUrl,
      connectTimeout: requestTimeout,
      receiveTimeout: requestTimeout,
      sendTimeout: uploadTimeout,
    );
    dio = Dio(options);
    _bare = Dio(options.copyWith(validateStatus: (_) => true));
    if (adapter != null) {
      dio.httpClientAdapter = adapter;
      _bare.httpClientAdapter = adapter;
    }
    dio.interceptors.add(
      InterceptorsWrapper(onRequest: _onRequest, onError: _onError),
    );
    api = FlyGolfApi(dio);
  }

  final TokenStore store;
  final DateTime Function() _now;

  /// Called when refresh fails and the tokens are cleared: the session is over, go to the sign-in screen.
  void Function()? onSessionExpired;

  late final Dio dio;
  late final Dio _bare;
  late final FlyGolfApi api;
  Future<StoredTokens?>? _refreshing;

  /// Calls the API through the OpenAPI-generated client; every error becomes an [ApiError].
  Future<T> call<T>(Future<T> Function(FlyGolfApi api) request) async {
    try {
      return await request(api);
    } on DioException catch (e) {
      throw _toApiError(e);
    } on ApiError {
      rethrow;
    } catch (_) {
      // Body does not match the contract format.
      throw const ApiError(0, 'INTERNAL_ERROR');
    }
  }

  /// Sign-in endpoints send no Bearer and do not refresh on 401. All other endpoints send it, including
  /// `POST /auth/logout` (the contract says `security: []` but the server needs Bearer to know which session to revoke).
  static const publicPaths = {
    '/auth/otp/request',
    '/auth/otp/verify',
    '/auth/refresh',
  };

  static bool _needsAuth(RequestOptions o) => !publicPaths.contains(o.path);

  Future<void> _onRequest(
    RequestOptions options,
    RequestInterceptorHandler handler,
  ) async {
    if (_needsAuth(options) && options.extra[_retriedKey] != true) {
      final tokens = await store.get();
      if (tokens != null) {
        options.headers['Authorization'] = 'Bearer ${tokens.accessToken}';
        options.extra[_sentTokenKey] = tokens.accessToken;
      }
    }
    handler.next(options);
  }

  Future<void> _onError(
    DioException err,
    ErrorInterceptorHandler handler,
  ) async {
    final options = err.requestOptions;
    final sent = options.extra[_sentTokenKey];
    if (err.response?.statusCode != 401 ||
        sent is! String ||
        options.extra[_retriedKey] == true) {
      return handler.next(err);
    }
    try {
      // Another request refreshed while this one waited: use the new token, do not refresh again.
      final latest = await store.get();
      final fresh = latest != null && latest.accessToken != sent
          ? latest
          : await _refreshOnce();
      if (fresh == null) return handler.next(err);
      options.headers['Authorization'] = 'Bearer ${fresh.accessToken}';
      options.extra[_retriedKey] = true;
      final data = options.data;
      if (data is FormData) options.data = data.clone();
      handler.resolve(await dio.fetch<dynamic>(options));
    } on DioException catch (e) {
      handler.next(e);
    } on ApiError catch (e) {
      handler.next(err.copyWith(error: e));
    }
  }

  Future<StoredTokens?> _refreshOnce() {
    return _refreshing ??= _refresh().whenComplete(() => _refreshing = null);
  }

  /// Returns `null` when the session is over (tokens cleared).
  Future<StoredTokens?> _refresh() async {
    final current = await store.get();
    if (current == null) return null;
    final Response<dynamic> res;
    try {
      res = await _bare.post<dynamic>(
        '/auth/refresh',
        data: {'refreshToken': current.refreshToken},
      );
    } on DioException {
      throw const ApiError(0, ApiError.network);
    }
    final status = res.statusCode ?? 0;
    if (status == 401 || status == 403) {
      await store.clear();
      onSessionExpired?.call();
      return null;
    }
    final body = res.data;
    if (status != 200 || body is! Map<String, Object?>) {
      throw toApiError(status, body);
    }
    final tokens = body['tokens'];
    if (tokens is! Map<String, Object?>) {
      throw ApiError(status, 'INTERNAL_ERROR');
    }
    final next = StoredTokens.from(AuthTokens.fromJson(tokens), _now());
    await store.set(next);
    return next;
  }

  static ApiError _toApiError(DioException e) {
    final inner = e.error;
    if (inner is ApiError) return inner;
    final res = e.response;
    if (res == null) return const ApiError(0, ApiError.network);
    return toApiError(res.statusCode ?? 0, res.data);
  }
}
