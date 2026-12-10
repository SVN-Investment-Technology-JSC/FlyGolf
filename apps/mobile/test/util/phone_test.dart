import 'package:flutter_test/flutter_test.dart';
import 'package:flygolf/util/phone.dart';

void main() {
  group('normalizePhone (BE-01, BE-02)', () {
    test('nhận các cách viết số di động hợp lệ', () {
      for (final input in [
        '0912345678',
        '912 345 678',
        '+84 912-345-678',
        '84912345678',
        '(091) 234.5678',
      ]) {
        expect(normalizePhone(input), '+84912345678', reason: input);
      }
      expect(normalizePhone('0900000001'), '+84900000001');
      expect(normalizePhone('0388123456'), '+84388123456');
    });

    test('từ chối số bàn, thiếu số, chữ, rỗng', () {
      for (final input in [
        '0212345678',
        '091234567',
        '09123456789',
        'abc',
        '',
        '+1 912345678',
      ]) {
        expect(normalizePhone(input), isNull, reason: input);
      }
    });
  });

  group('formatPhone', () {
    test('chia nhóm 3 số để đọc', () {
      expect(formatPhone('+84912345678'), '+84 912 345 678');
    });
    test('giữ nguyên chuỗi không đúng dạng', () {
      expect(formatPhone('0912'), '0912');
    });
  });
}
