import 'package:flutter_test/flutter_test.dart';
import 'package:flygolf/api/config.dart';
import 'package:flygolf/api/url.dart';

void main() {
  const api = 'http://192.168.1.5:8080/api/v1';

  group('assetUrl (BE-04)', () {
    test('ghép host của API vào đường dẫn tương đối', () {
      expect(
        assetUrl('/api/v1/uploads/avatars/a.png', api),
        'http://192.168.1.5:8080/api/v1/uploads/avatars/a.png',
      );
      expect(
        assetUrl(
          '/api/v1/uploads/avatars/a.png',
          'https://staging.example.vn/api/v1',
        ),
        'https://staging.example.vn/api/v1/uploads/avatars/a.png',
      );
    });

    test('giữ nguyên URL tuyệt đối', () {
      expect(
        assetUrl('https://cdn.example.vn/a.png', api),
        'https://cdn.example.vn/a.png',
      );
    });

    test('không có ảnh thì trả null', () {
      expect(assetUrl(null, api), isNull);
      expect(assetUrl('', api), isNull);
    });
  });

  group('resolveApiUrl', () {
    test('dùng API_URL nếu có, bỏ dấu / cuối', () {
      expect(resolveApiUrl(fromEnv: '$api/', isAndroid: true), api);
    });
    test('mặc định: gateway local; Android emulator qua 10.0.2.2', () {
      expect(
        resolveApiUrl(fromEnv: '', isAndroid: true),
        'http://10.0.2.2:8080/api/v1',
      );
      expect(
        resolveApiUrl(fromEnv: '', isAndroid: false),
        'http://localhost:8080/api/v1',
      );
    });
  });
}
