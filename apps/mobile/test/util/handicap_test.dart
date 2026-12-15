import 'package:flutter_test/flutter_test.dart';
import 'package:flygolf/util/handicap.dart';

double? ok(String s) => switch (parseHandicap(s)) {
  HandicapOk(:final value) => value,
  HandicapInvalid() => fail('$s phải hợp lệ'),
};

String err(String s) => switch (parseHandicap(s)) {
  HandicapInvalid(:final error) => error.code,
  HandicapOk() => fail('$s phải bị từ chối'),
};

void main() {
  group('parseHandicap (BE-03)', () {
    test('nhận số 0–54, tối đa một chữ số thập phân', () {
      expect(ok('0'), 0);
      expect(ok('18.5'), 18.5);
      expect(ok('18,5'), 18.5);
      expect(ok(' 54 '), 54);
    });

    test('ô trống là không khai', () {
      expect(ok(''), isNull);
      expect(ok('   '), isNull);
    });

    test('từ chối số ngoài khoảng, âm, nhiều chữ số thập phân, chữ', () {
      expect(err('54.1'), 'RANGE');
      expect(err('60'), 'RANGE');
      expect(err('-1'), 'NOT_NUMBER');
      expect(err('18.55'), 'PRECISION');
      expect(err('abc'), 'NOT_NUMBER');
      expect(err('1e2'), 'NOT_NUMBER');
    });
  });
}
