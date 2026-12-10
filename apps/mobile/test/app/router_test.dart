import 'package:flutter_test/flutter_test.dart';
import 'package:flygolf/api/api_error.dart';
import 'package:flygolf/api/generated/fly_golf_api.dart';
import 'package:flygolf/app/router.dart';
import 'package:flygolf/auth/session.dart';

Me me({bool profile = false}) => Me.fromJson({
  'id': '00000000-0000-4000-8000-000000000001',
  'displayName': 'An',
  'avatarUrl': null,
  'roles': ['golfer'],
  'profile': profile
      ? {'areaId': null, 'region': null, 'handicap': null}
      : null,
});

void main() {
  group('redirectFor', () {
    test('đang mở app hoặc lỗi lúc mở: giữ ở màn chờ', () {
      expect(redirectFor(const SessionState(), Routes.login), Routes.boot);
      expect(
        redirectFor(
          const SessionState(
            loading: false,
            bootError: ApiError(0, ApiError.network),
          ),
          Routes.explore,
        ),
        Routes.boot,
      );
    });

    test('chưa đăng nhập chỉ mở nhóm đăng nhập', () {
      const s = SessionState(loading: false);
      expect(redirectFor(s, Routes.boot), Routes.login);
      expect(redirectFor(s, Routes.explore), Routes.login);
      expect(redirectFor(s, Routes.setupProfile), Routes.login);
      expect(redirectFor(s, Routes.otp), isNull);
      expect(redirectFor(s, Routes.register), isNull);
      expect(redirectFor(s, '/legal/terms'), isNull);
    });

    test('golfer chưa có hồ sơ chỉ mở màn hồ sơ lần đầu', () {
      final s = SessionState(loading: false, me: me());
      expect(redirectFor(s, Routes.login), Routes.setupProfile);
      expect(redirectFor(s, Routes.explore), Routes.setupProfile);
      expect(redirectFor(s, Routes.setupProfile), isNull);
    });

    test('đã đăng nhập không quay lại màn đăng nhập', () {
      final s = SessionState(loading: false, me: me(profile: true));
      expect(redirectFor(s, Routes.login), Routes.explore);
      expect(redirectFor(s, Routes.otp), Routes.explore);
      expect(redirectFor(s, Routes.setupProfile), Routes.explore);
      expect(redirectFor(s, Routes.boot), Routes.explore);
      expect(redirectFor(s, Routes.profile), isNull);
    });
  });
}
