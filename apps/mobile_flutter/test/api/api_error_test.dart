import 'package:flutter_test/flutter_test.dart';
import 'package:flygolf/api/api_error.dart';
import 'package:flygolf/i18n/strings.g.dart';

ApiError validation(
  String field,
  String code, [
  String message = 'Lỗi trường',
]) => toApiError(422, {
  'code': 'VALIDATION_FAILED',
  'message': 'Dữ liệu không hợp lệ.',
  'details': {
    'fields': [
      {'field': field, 'code': code, 'message': message},
    ],
  },
});

ApiError coded(int status, String code, [String message = 'x']) =>
    toApiError(status, {'code': code, 'message': message, 'details': null});

void main() {
  tearDown(() => LocaleSettings.setLocaleSync(AppLocale.vi));

  group('messageFor, tiếng Việt (BE-07, BE-08)', () {
    setUp(() => LocaleSettings.setLocaleSync(AppLocale.vi));

    test('mã OTP sai hoặc hết hạn', () {
      expect(messageFor(validation('code', 'INVALID')), 'Mã OTP không đúng.');
      expect(
        messageFor(validation('code', 'EXPIRED')),
        'Mã OTP đã hết hạn. Vui lòng gửi lại mã.',
      );
    });

    test(
      'lỗi trường dịch theo field và code; chưa có khoá dùng câu của server',
      () {
        expect(
          messageFor(validation('handicap', 'RANGE', 'x')),
          'Handicap phải từ 0 đến 54.',
        );
        expect(
          fieldMessage(
            const FieldError(
              field: 'capacity',
              code: 'MAX',
              message: 'Tối đa 4 người',
            ),
          ),
          'Tối đa 4 người',
        );
      },
    );

    test('quá số lần: theo ngữ cảnh; không ngữ cảnh thì câu của server', () {
      final limited = coded(
        429,
        'RATE_LIMITED',
        'Bạn đã gửi quá nhiều yêu cầu xin vào.',
      );
      expect(
        messageFor(limited, context: ErrorContext.otpRequest),
        'Bạn đã yêu cầu mã quá nhiều lần. Vui lòng thử lại sau.',
      );
      expect(
        messageFor(limited, context: ErrorContext.otpVerify),
        'Bạn đã nhập sai quá nhiều lần. Vui lòng yêu cầu mã mới.',
      );
      expect(messageFor(limited), 'Bạn đã gửi quá nhiều yêu cầu xin vào.');
      expect(
        messageFor(toApiError(429, null)),
        'Bạn thao tác quá nhanh. Vui lòng thử lại sau.',
      );
    });

    test('hết phiên, lỗi mạng, lỗi server, mã đã biết', () {
      expect(
        messageFor(toApiError(401, null)),
        'Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.',
      );
      expect(
        messageFor(const ApiError(0, ApiError.network)),
        'Không kết nối được. Kiểm tra mạng rồi thử lại.',
      );
      expect(
        messageFor(toApiError(503, null)),
        'Hệ thống đang gặp sự cố. Vui lòng thử lại sau.',
      );
      expect(messageFor(coded(409, 'FLIGHT_FULL')), 'Flight đã đủ người.');
      expect(
        messageFor(coded(409, 'STALE_VERSION')),
        'Flight vừa được người khác sửa. Tải lại rồi thử lại.',
      );
    });

    test('mã chưa biết dùng message của server', () {
      expect(
        messageFor(coded(409, 'SOMETHING_NEW', 'Câu mới của server.')),
        'Câu mới của server.',
      );
    });

    test('lỗi không phải ApiError', () {
      expect(messageFor(Exception('x')), 'Có lỗi xảy ra. Vui lòng thử lại.');
    });
  });

  group('messageFor, tiếng Anh (BE-07, BE-08)', () {
    setUp(() => LocaleSettings.setLocaleSync(AppLocale.en));

    test('dịch theo code, không lẫn câu tiếng Việt của server', () {
      expect(
        messageFor(validation('code', 'INVALID')),
        'That code is incorrect.',
      );
      expect(
        messageFor(const ApiError(0, ApiError.network)),
        "Can't connect. Check your connection and try again.",
      );
      final limited = coded(
        429,
        'RATE_LIMITED',
        'Bạn đã yêu cầu mã quá nhiều lần.',
      );
      expect(
        messageFor(limited, context: ErrorContext.otpRequest),
        "You've requested too many codes. Please try again later.",
      );
      expect(
        messageFor(limited),
        "You're going too fast. Please try again later.",
      );
      expect(
        messageFor(coded(403, 'FORBIDDEN', 'Không có quyền.')),
        "You don't have permission to do this.",
      );
    });

    test('mã và trường chưa biết dùng câu chung', () {
      expect(
        messageFor(coded(409, 'SOMETHING_NEW', 'Câu mới của server.')),
        'Something went wrong. Please try again.',
      );
      expect(
        fieldMessage(
          const FieldError(
            field: 'capacity',
            code: 'MAX',
            message: 'Tối đa 4 người',
          ),
        ),
        "Some details aren't valid. Check the fields you entered.",
      );
    });
  });
}
