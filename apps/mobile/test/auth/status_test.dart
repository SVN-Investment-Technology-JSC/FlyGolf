import 'package:flutter_test/flutter_test.dart';
import 'package:flygolf/api/generated/fly_golf_api.dart';
import 'package:flygolf/auth/status.dart';

Me me(List<String> roles, {bool profile = false}) => Me.fromJson({
  'id': '00000000-0000-4000-8000-000000000001',
  'displayName': 'An',
  'avatarUrl': null,
  'roles': roles,
  'profile': profile
      ? {'areaId': null, 'region': null, 'handicap': null}
      : null,
});

void main() {
  group('statusOf (BE-09)', () {
    test('chưa có người dùng là chưa đăng nhập', () {
      expect(statusOf(null), SessionStatus.signedOut);
    });
    test('golfer chưa có hồ sơ phải qua màn hồ sơ lần đầu', () {
      expect(statusOf(me(['golfer'])), SessionStatus.onboarding);
      expect(statusOf(me(['golfer', 'partner'])), SessionStatus.onboarding);
    });
    test('golfer có hồ sơ vào thẳng tab', () {
      expect(statusOf(me(['golfer'], profile: true)), SessionStatus.signedIn);
    });
    test('tài khoản không có vai trò golfer không bị bắt điền hồ sơ', () {
      expect(statusOf(me(['partner'])), SessionStatus.signedIn);
      expect(statusOf(me(['admin_manager'])), SessionStatus.signedIn);
    });
  });
}
