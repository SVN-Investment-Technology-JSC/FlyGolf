import 'dart:async';

import 'package:dio/dio.dart';

import 'api_error.dart';
import 'generated/fly_golf_api.dart';
import 'token_store.dart';

/// Quá thời gian này mà chưa có phản hồi thì coi như lỗi mạng; gửi ảnh được chờ lâu hơn.
const requestTimeout = Duration(seconds: 15);
const uploadTimeout = Duration(seconds: 60);

const _sentTokenKey = 'fg.sentToken';
const _retriedKey = 'fg.retried';

/// Client gọi API cho mobile (conventions mục 7): `Authorization: Bearer`, gặp 401 thì gọi
/// `POST /auth/refresh { refreshToken }` rồi gọi lại.
///
/// Refresh token xoay vòng và chỉ dùng được một lần: hai request cùng làm mới sẽ khiến lần sau nhận 401
/// và đăng xuất nhầm. Vì vậy mọi request gặp 401 cùng lúc chờ chung một lần làm mới.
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

  /// Gọi khi refresh thất bại và token đã bị xoá: phiên đã hết, về màn đăng nhập.
  void Function()? onSessionExpired;

  late final Dio dio;
  late final Dio _bare;
  late final FlyGolfApi api;
  Future<StoredTokens?>? _refreshing;

  /// Gọi API qua client sinh từ OpenAPI; mọi lỗi đổi thành [ApiError].
  Future<T> call<T>(Future<T> Function(FlyGolfApi api) request) async {
    try {
      return await request(api);
    } on DioException catch (e) {
      throw _toApiError(e);
    } on ApiError {
      rethrow;
    } catch (_) {
      // Body sai định dạng so với hợp đồng.
      throw const ApiError(0, 'INTERNAL_ERROR');
    }
  }

  /// Endpoint đăng nhập không gửi Bearer và không làm mới khi 401. Các endpoint khác đều gửi, kể cả
  /// `POST /auth/logout` (hợp đồng ghi `security: []` nhưng server cần Bearer để biết phiên nào cần hủy).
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
      // Request khác đã làm mới trong lúc request này chờ: dùng token mới, không làm mới lần nữa.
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

  /// Trả `null` khi phiên đã hết (token đã bị xoá).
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
