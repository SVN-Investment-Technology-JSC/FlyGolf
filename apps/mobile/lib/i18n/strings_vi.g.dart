///
/// Generated file. Do not edit.
///
// coverage:ignore-file
// ignore_for_file: type=lint, unused_import
// dart format off

part of 'strings.g.dart';

// Path: <root>
typedef TranslationsVi = Translations; // ignore: unused_element
class Translations with BaseTranslations<AppLocale, Translations> {
	/// Returns the current translations of the given [context].
	///
	/// Usage:
	/// final t = Translations.of(context);
	static Translations of(BuildContext context) => InheritedLocaleData.of<AppLocale, Translations>(context).translations;

	/// You can call this constructor and build your own translation instance of this locale.
	/// Constructing via the enum [AppLocale.build] is preferred.
	Translations({Map<String, Node>? overrides, PluralResolver? cardinalResolver, PluralResolver? ordinalResolver, TranslationMetadata<AppLocale, Translations>? meta})
		: assert(overrides == null, 'Set "translation_overrides: true" in order to enable this feature.'),
		  _meta = meta ?? TranslationMetadata(
		    locale: AppLocale.vi,
		    overrides: overrides ?? {},
		    cardinalResolver: cardinalResolver,
		    ordinalResolver: ordinalResolver,
		  ) {
		_meta.setFlatMapFunction(_flatMapFunction);
	}

	/// Metadata for the translations of <vi>.
	final TranslationMetadata<AppLocale, Translations> _meta;
	@override TranslationMetadata<AppLocale, Translations> get $meta => _meta;

	/// Access flat map
	dynamic operator[](String key) => _meta.getTranslation(key);

	late final Translations _root = this; // ignore: unused_field

	Translations $copyWith({TranslationMetadata<AppLocale, Translations>? meta}) => Translations(meta: meta ?? this.$meta);

	// Translations
	late final Translations$common$vi common = Translations$common$vi.internal(_root);
	late final Translations$language$vi language = Translations$language$vi.internal(_root);
	late final Translations$boot$vi boot = Translations$boot$vi.internal(_root);
	late final Translations$screenState$vi screenState = Translations$screenState$vi.internal(_root);
	late final Translations$statusTag$vi statusTag = Translations$statusTag$vi.internal(_root);
	late final Translations$dataSource$vi dataSource = Translations$dataSource$vi.internal(_root);
	late final Translations$weekday$vi weekday = Translations$weekday$vi.internal(_root);
	late final Translations$explore$vi explore = Translations$explore$vi.internal(_root);
	late final Translations$course$vi course = Translations$course$vi.internal(_root);
	late final Translations$tabs$vi tabs = Translations$tabs$vi.internal(_root);
	late final Translations$auth$vi auth = Translations$auth$vi.internal(_root);
	late final Translations$legal$vi legal = Translations$legal$vi.internal(_root);
	late final Translations$onboarding$vi onboarding = Translations$onboarding$vi.internal(_root);
	late final Translations$profile$vi profile = Translations$profile$vi.internal(_root);
	late final Translations$placeholder$vi placeholder = Translations$placeholder$vi.internal(_root);
	late final Translations$validation$vi validation = Translations$validation$vi.internal(_root);
	late final Translations$errors$vi errors = Translations$errors$vi.internal(_root);
}

// Path: common
class Translations$common$vi {
	Translations$common$vi.internal(this._root);

	final Translations _root; // ignore: unused_field

	// Translations

	/// vi: 'Quay lại'
	String get back => 'Quay lại';

	/// vi: 'Thử lại'
	String get retry => 'Thử lại';

	/// vi: 'Đang thử lại…'
	String get retrying => 'Đang thử lại…';

	/// vi: 'Đang tải…'
	String get loading => 'Đang tải…';

	/// vi: 'Đang xử lý…'
	String get processing => 'Đang xử lý…';

	/// vi: 'Bắt buộc'
	String get required => 'Bắt buộc';

	/// vi: 'Đăng xuất'
	String get signOut => 'Đăng xuất';

	/// vi: 'Đang đăng xuất…'
	String get signingOut => 'Đang đăng xuất…';
}

// Path: language
class Translations$language$vi {
	Translations$language$vi.internal(this._root);

	final Translations _root; // ignore: unused_field

	// Translations

	/// vi: 'Ngôn ngữ'
	String get label => 'Ngôn ngữ';

	/// vi: 'Tiếng Việt'
	String get vi => 'Tiếng Việt';

	/// vi: 'English'
	String get en => 'English';
}

// Path: boot
class Translations$boot$vi {
	Translations$boot$vi.internal(this._root);

	final Translations _root; // ignore: unused_field

	// Translations

	/// vi: 'Đang mở FlyGolf…'
	String get loading => 'Đang mở FlyGolf…';

	/// vi: 'Chưa mở được tài khoản'
	String get errorTitle => 'Chưa mở được tài khoản';
}

// Path: screenState
class Translations$screenState$vi {
	Translations$screenState$vi.internal(this._root);

	final Translations _root; // ignore: unused_field

	// Translations

	/// vi: 'Chưa tải được'
	String get errorTitle => 'Chưa tải được';
}

// Path: statusTag
class Translations$statusTag$vi {
	Translations$statusTag$vi.internal(this._root);

	final Translations _root; // ignore: unused_field

	// Translations

	/// vi: 'Trạng thái: {{label}}'
	String a11y({required Object label}) => 'Trạng thái: ${label}';

	late final Translations$statusTag$flight$vi flight = Translations$statusTag$flight$vi.internal(_root);
	late final Translations$statusTag$courseRequest$vi courseRequest = Translations$statusTag$courseRequest$vi.internal(_root);
	late final Translations$statusTag$course$vi course = Translations$statusTag$course$vi.internal(_root);
}

// Path: dataSource
class Translations$dataSource$vi {
	Translations$dataSource$vi.internal(this._root);

	final Translations _root; // ignore: unused_field

	// Translations

	/// vi: 'Đối tác sân'
	String get partner => 'Đối tác sân';

	/// vi: 'FlyGolf nhập'
	String get admin => 'FlyGolf nhập';

	/// vi: 'Thông tin danh bạ'
	String get directory => 'Thông tin danh bạ';

	/// vi: 'Mặc định của FlyGolf'
	String get platform_default => 'Mặc định của FlyGolf';
}

// Path: weekday
class Translations$weekday$vi {
	Translations$weekday$vi.internal(this._root);

	final Translations _root; // ignore: unused_field

	// Translations

	/// vi: 'T2'
	String get mon => 'T2';

	/// vi: 'T3'
	String get tue => 'T3';

	/// vi: 'T4'
	String get wed => 'T4';

	/// vi: 'T5'
	String get thu => 'T5';

	/// vi: 'T6'
	String get fri => 'T6';

	/// vi: 'T7'
	String get sat => 'T7';

	/// vi: 'CN'
	String get sun => 'CN';
}

// Path: explore
class Translations$explore$vi {
	Translations$explore$vi.internal(this._root);

	final Translations _root; // ignore: unused_field

	// Translations

	/// vi: 'Khám phá sân'
	String get title => 'Khám phá sân';

	/// vi: 'Tìm sân'
	String get searchLabel => 'Tìm sân';

	/// vi: 'Tìm theo tên sân'
	String get searchPlaceholder => 'Tìm theo tên sân';

	/// vi: 'Xoá từ khoá'
	String get clearSearch => 'Xoá từ khoá';

	/// vi: 'Lọc theo khu vực'
	String get areaFilter => 'Lọc theo khu vực';

	/// vi: 'Tất cả'
	String get allAreas => 'Tất cả';

	/// vi: 'Không tìm thấy sân phù hợp'
	String get emptyTitle => 'Không tìm thấy sân phù hợp';

	/// vi: 'Không có sân nào tên "{{query}}" ở {{area}}. Thử bỏ lọc khu vực hoặc đổi từ khoá.'
	String emptyQueryArea({required Object query, required Object area}) => 'Không có sân nào tên "${query}" ở ${area}. Thử bỏ lọc khu vực hoặc đổi từ khoá.';

	/// vi: 'Không có sân nào tên "{{query}}". Thử đổi từ khoá.'
	String emptyQuery({required Object query}) => 'Không có sân nào tên "${query}". Thử đổi từ khoá.';

	/// vi: 'Chưa có sân nào ở {{area}}.'
	String emptyArea({required Object area}) => 'Chưa có sân nào ở ${area}.';

	/// vi: 'Chưa có sân nào được công bố.'
	String get emptyAll => 'Chưa có sân nào được công bố.';

	/// vi: 'Xem tất cả khu vực'
	String get showAllAreas => 'Xem tất cả khu vực';

	/// vi: 'Không tải được danh sách sân'
	String get loadError => 'Không tải được danh sách sân';

	/// vi: 'Chưa tải thêm được. Chạm để thử lại.'
	String get loadMoreError => 'Chưa tải thêm được. Chạm để thử lại.';
}

// Path: course
class Translations$course$vi {
	Translations$course$vi.internal(this._root);

	final Translations _root; // ignore: unused_field

	// Translations

	/// vi: '{{area}} · {{holes}} hố'
	String areaHoles({required Object area, required Object holes}) => '${area} · ${holes} hố';

	/// vi: '{{holes}} hố'
	String holes({required Object holes}) => '${holes} hố';

	/// vi: 'Đối tác đã xác minh'
	String get verified => 'Đối tác đã xác minh';

	/// vi: 'Thông tin danh bạ'
	String get directory => 'Thông tin danh bạ';

	/// vi: 'Có lịch bảo trì trong 7 ngày tới'
	String get maintenanceSoon => 'Có lịch bảo trì trong 7 ngày tới';

	/// vi: 'Giá tham khảo từ'
	String get priceFrom => 'Giá tham khảo từ';

	/// vi: '/người'
	String get perPerson => '/người';

	/// vi: 'Chưa có giá tham khảo'
	String get noPrice => 'Chưa có giá tham khảo';

	/// vi: 'Cập nhật lúc {{time}} · {{source}}'
	String updatedAt({required Object time, required Object source}) => 'Cập nhật lúc ${time} · ${source}';

	/// vi: 'Tình trạng cập nhật lúc {{time}}'
	String statusUpdatedAt({required Object time}) => 'Tình trạng cập nhật lúc ${time}';

	/// vi: 'Tình trạng cập nhật lúc {{time}} · {{source}}'
	String statusUpdatedAtSource({required Object time, required Object source}) => 'Tình trạng cập nhật lúc ${time} · ${source}';

	late final Translations$course$detail$vi detail = Translations$course$detail$vi.internal(_root);
}

// Path: tabs
class Translations$tabs$vi {
	Translations$tabs$vi.internal(this._root);

	final Translations _root; // ignore: unused_field

	// Translations

	/// vi: 'Khám phá'
	String get index => 'Khám phá';

	/// vi: 'Flight'
	String get flights => 'Flight';

	/// vi: 'Chuyến'
	String get trips => 'Chuyến';

	/// vi: 'Thông báo'
	String get notifications => 'Thông báo';

	/// vi: 'Hồ sơ'
	String get profile => 'Hồ sơ';
}

// Path: auth
class Translations$auth$vi {
	Translations$auth$vi.internal(this._root);

	final Translations _root; // ignore: unused_field

	// Translations
	late final Translations$auth$login$vi login = Translations$auth$login$vi.internal(_root);
	late final Translations$auth$otp$vi otp = Translations$auth$otp$vi.internal(_root);
	late final Translations$auth$register$vi register = Translations$auth$register$vi.internal(_root);
}

// Path: legal
class Translations$legal$vi {
	Translations$legal$vi.internal(this._root);

	final Translations _root; // ignore: unused_field

	// Translations

	/// vi: 'Phiên bản {{version}}'
	String version({required Object version}) => 'Phiên bản ${version}';

	late final Translations$legal$terms$vi terms = Translations$legal$terms$vi.internal(_root);
	late final Translations$legal$privacy$vi privacy = Translations$legal$privacy$vi.internal(_root);
}

// Path: onboarding
class Translations$onboarding$vi {
	Translations$onboarding$vi.internal(this._root);

	final Translations _root; // ignore: unused_field

	// Translations
	late final Translations$onboarding$profile$vi profile = Translations$onboarding$profile$vi.internal(_root);
}

// Path: profile
class Translations$profile$vi {
	Translations$profile$vi.internal(this._root);

	final Translations _root; // ignore: unused_field

	// Translations

	/// vi: 'Hồ sơ'
	String get title => 'Hồ sơ';

	/// vi: 'Khu vực: {{area}}'
	String area({required Object area}) => 'Khu vực: ${area}';

	/// vi: 'Handicap tự khai: {{value}}'
	String handicap({required Object value}) => 'Handicap tự khai: ${value}';

	/// vi: 'Bộ component (dev)'
	String get devKit => 'Bộ component (dev)';

	List<String> get todo => [
		'Sửa hồ sơ',
		'Chia sẻ số điện thoại',
		'Danh sách đã chặn',
		'Yêu cầu xóa tài khoản',
	];
}

// Path: placeholder
class Translations$placeholder$vi {
	Translations$placeholder$vi.internal(this._root);

	final Translations _root; // ignore: unused_field

	// Translations
	late final Translations$placeholder$flights$vi flights = Translations$placeholder$flights$vi.internal(_root);
	late final Translations$placeholder$trips$vi trips = Translations$placeholder$trips$vi.internal(_root);
	late final Translations$placeholder$notifications$vi notifications = Translations$placeholder$notifications$vi.internal(_root);
	late final Translations$placeholder$createFlight$vi createFlight = Translations$placeholder$createFlight$vi.internal(_root);
}

// Path: validation
class Translations$validation$vi {
	Translations$validation$vi.internal(this._root);

	final Translations _root; // ignore: unused_field

	// Translations
	late final Translations$validation$phone$vi phone = Translations$validation$phone$vi.internal(_root);
	late final Translations$validation$handicap$vi handicap = Translations$validation$handicap$vi.internal(_root);
	late final Translations$validation$avatar$vi avatar = Translations$validation$avatar$vi.internal(_root);
}

// Path: errors
class Translations$errors$vi {
	Translations$errors$vi.internal(this._root);

	final Translations _root; // ignore: unused_field

	// Translations

	/// vi: 'Có lỗi xảy ra. Vui lòng thử lại.'
	String get unknown => 'Có lỗi xảy ra. Vui lòng thử lại.';

	late final Translations$errors$code$vi code = Translations$errors$code$vi.internal(_root);
	late final Translations$errors$rateLimited$vi rateLimited = Translations$errors$rateLimited$vi.internal(_root);
	late final Translations$errors$field$vi field = Translations$errors$field$vi.internal(_root);
}

// Path: statusTag.flight
class Translations$statusTag$flight$vi {
	Translations$statusTag$flight$vi.internal(this._root);

	final Translations _root; // ignore: unused_field

	// Translations

	/// vi: 'Nháp'
	String get draft => 'Nháp';

	/// vi: 'Đang tuyển'
	String get recruiting => 'Đang tuyển';

	/// vi: 'Đủ người'
	String get ready => 'Đủ người';

	/// vi: 'Sân đã xác nhận'
	String get confirmed => 'Sân đã xác nhận';

	/// vi: 'Đã chơi'
	String get completed => 'Đã chơi';

	/// vi: 'Đã hủy'
	String get cancelled => 'Đã hủy';
}

// Path: statusTag.courseRequest
class Translations$statusTag$courseRequest$vi {
	Translations$statusTag$courseRequest$vi.internal(this._root);

	final Translations _root; // ignore: unused_field

	// Translations

	/// vi: 'Chờ sân xác nhận'
	String get pending => 'Chờ sân xác nhận';

	/// vi: 'Sân đã xác nhận'
	String get confirmed => 'Sân đã xác nhận';

	/// vi: 'Sân từ chối'
	String get rejected => 'Sân từ chối';

	/// vi: 'Sân đề xuất giờ khác'
	String get change_requested => 'Sân đề xuất giờ khác';

	/// vi: 'Đã hủy yêu cầu'
	String get cancelled => 'Đã hủy yêu cầu';
}

// Path: statusTag.course
class Translations$statusTag$course$vi {
	Translations$statusTag$course$vi.internal(this._root);

	final Translations _root; // ignore: unused_field

	// Translations

	/// vi: 'Hoạt động'
	String get active => 'Hoạt động';

	/// vi: 'Hoạt động giới hạn'
	String get limited => 'Hoạt động giới hạn';

	/// vi: 'Tạm đóng'
	String get closed => 'Tạm đóng';
}

// Path: course.detail
class Translations$course$detail$vi {
	Translations$course$detail$vi.internal(this._root);

	final Translations _root; // ignore: unused_field

	// Translations

	/// vi: 'Chi tiết sân'
	String get title => 'Chi tiết sân';

	/// vi: 'Ảnh sân {{name}}'
	String photo({required Object name}) => 'Ảnh sân ${name}';

	/// vi: 'Sân chưa có ảnh'
	String get noPhoto => 'Sân chưa có ảnh';

	/// vi: 'Giờ hoạt động'
	String get openingHours => 'Giờ hoạt động';

	/// vi: 'Chưa có giờ hoạt động'
	String get noOpeningHours => 'Chưa có giờ hoạt động';

	/// vi: 'Liên hệ'
	String get contact => 'Liên hệ';

	/// vi: 'Gọi {{phone}}'
	String call({required Object phone}) => 'Gọi ${phone}';

	/// vi: 'Không mở được trình gọi điện.'
	String get callError => 'Không mở được trình gọi điện.';

	/// vi: 'Chỉ đường'
	String get directions => 'Chỉ đường';

	/// vi: 'Mở ứng dụng bản đồ'
	String get directionsHint => 'Mở ứng dụng bản đồ';

	/// vi: 'Không mở được ứng dụng bản đồ.'
	String get directionsError => 'Không mở được ứng dụng bản đồ.';

	/// vi: 'Khung giờ nhận yêu cầu'
	String get intakeTitle => 'Khung giờ nhận yêu cầu';

	/// vi: 'Sân xác nhận theo yêu cầu, không phải đặt chỗ ngay.'
	String get intakeNote => 'Sân xác nhận theo yêu cầu, không phải đặt chỗ ngay.';

	/// vi: 'Bảo trì'
	String get maintenanceTitle => 'Bảo trì';

	/// vi: '{{from}} – {{to}}'
	String maintenanceRange({required Object from, required Object to}) => '${from} – ${to}';

	/// vi: 'Từ {{from}}'
	String maintenanceFrom({required Object from}) => 'Từ ${from}';

	/// vi: 'Sân tạm đóng cửa'
	String get closedTitle => 'Sân tạm đóng cửa';

	/// vi: 'Sân chưa có đối tác trên FlyGolf. Thông tin có thể chưa mới; yêu cầu sân sẽ được FlyGolf liên hệ giúp.'
	String get unverifiedNote => 'Sân chưa có đối tác trên FlyGolf. Thông tin có thể chưa mới; yêu cầu sân sẽ được FlyGolf liên hệ giúp.';

	/// vi: 'Giá và điều kiện tham khảo'
	String get pricesTitle => 'Giá và điều kiện tham khảo';

	/// vi: 'Sân chưa có giá và điều kiện tham khảo.'
	String get noPrices => 'Sân chưa có giá và điều kiện tham khảo.';

	late final Translations$course$detail$audience$vi audience = Translations$course$detail$audience$vi.internal(_root);

	/// vi: 'Giá tham khảo'
	String get price => 'Giá tham khảo';

	/// vi: '{{price}}/người'
	String pricePerPerson({required Object price}) => '${price}/người';

	/// vi: 'Số người'
	String get players => 'Số người';

	/// vi: '{{min}}–{{max}} người, kể cả Host'
	String playersRange({required Object min, required Object max}) => '${min}–${max} người, kể cả Host';

	/// vi: 'Điều kiện'
	String get eligibility => 'Điều kiện';

	/// vi: 'Hủy'
	String get cancellation => 'Hủy';

	/// vi: 'Không có'
	String get none => 'Không có';

	/// vi: 'Cập nhật lúc {{time}} · {{source}} · Không phải giá cam kết'
	String configUpdatedAt({required Object time, required Object source}) => 'Cập nhật lúc ${time} · ${source} · Không phải giá cam kết';

	/// vi: 'Tạo Flight ở sân này'
	String get createFlight => 'Tạo Flight ở sân này';

	/// vi: 'Sân đang tạm đóng nên chưa tạo Flight được.'
	String get closedNoFlight => 'Sân đang tạm đóng nên chưa tạo Flight được.';

	/// vi: 'Sân này không còn hiển thị'
	String get notFoundTitle => 'Sân này không còn hiển thị';

	/// vi: 'Sân có thể đã bị ẩn khỏi danh bạ.'
	String get notFoundBody => 'Sân có thể đã bị ẩn khỏi danh bạ.';

	/// vi: 'Quay lại Khám phá'
	String get backToExplore => 'Quay lại Khám phá';

	/// vi: 'Không tải được thông tin sân'
	String get loadError => 'Không tải được thông tin sân';
}

// Path: auth.login
class Translations$auth$login$vi {
	Translations$auth$login$vi.internal(this._root);

	final Translations _root; // ignore: unused_field

	// Translations

	/// vi: 'Chào mừng đến FlyGolf'
	String get title => 'Chào mừng đến FlyGolf';

	/// vi: 'Đăng nhập bằng số điện thoại. Chúng tôi gửi mã 6 số để xác nhận, không cần mật khẩu.'
	String get lead => 'Đăng nhập bằng số điện thoại. Chúng tôi gửi mã 6 số để xác nhận, không cần mật khẩu.';

	/// vi: 'Số điện thoại'
	String get phoneLabel => 'Số điện thoại';

	/// vi: 'Số di động Việt Nam'
	String get phoneHelper => 'Số di động Việt Nam';

	/// vi: 'Nhận mã OTP'
	String get submit => 'Nhận mã OTP';

	/// vi: 'Đang gửi mã…'
	String get submitting => 'Đang gửi mã…';
}

// Path: auth.otp
class Translations$auth$otp$vi {
	Translations$auth$otp$vi.internal(this._root);

	final Translations _root; // ignore: unused_field

	// Translations

	/// vi: 'Nhập mã xác nhận'
	String get title => 'Nhập mã xác nhận';

	/// vi: 'Mã 6 số đã gửi đến {{phone}}.'
	String sentTo({required Object phone}) => 'Mã 6 số đã gửi đến ${phone}.';

	/// vi: 'Mã OTP 6 số, đã nhập {{count}} số'
	String a11yInput({required Object count}) => 'Mã OTP 6 số, đã nhập ${count} số';

	/// vi: 'Đang xác nhận…'
	String get verifying => 'Đang xác nhận…';

	/// vi: 'Gửi lại mã sau {{time}}'
	String resendIn({required Object time}) => 'Gửi lại mã sau ${time}';

	/// vi: 'Gửi lại mã'
	String get resend => 'Gửi lại mã';

	/// vi: 'Đang gửi…'
	String get resending => 'Đang gửi…';

	/// vi: 'Đổi số điện thoại'
	String get changePhone => 'Đổi số điện thoại';
}

// Path: auth.register
class Translations$auth$register$vi {
	Translations$auth$register$vi.internal(this._root);

	final Translations _root; // ignore: unused_field

	// Translations

	/// vi: 'Tạo tài khoản'
	String get title => 'Tạo tài khoản';

	/// vi: 'Số này chưa có tài khoản FlyGolf. Cho chúng tôi biết tên của bạn để tạo tài khoản.'
	String get lead => 'Số này chưa có tài khoản FlyGolf. Cho chúng tôi biết tên của bạn để tạo tài khoản.';

	/// vi: 'Tên hiển thị'
	String get nameLabel => 'Tên hiển thị';

	/// vi: 'Ví dụ: Nguyễn Văn An'
	String get namePlaceholder => 'Ví dụ: Nguyễn Văn An';

	/// vi: 'Thành viên trong Flight thấy tên này.'
	String get nameHelper => 'Thành viên trong Flight thấy tên này.';

	/// vi: 'Tên tối đa {{max}} ký tự.'
	String nameTooLong({required Object max}) => 'Tên tối đa ${max} ký tự.';

	/// vi: 'Điều khoản'
	String get termsSection => 'Điều khoản';

	/// vi: 'Tôi đồng ý Điều khoản sử dụng'
	String get agreeTerms => 'Tôi đồng ý Điều khoản sử dụng';

	/// vi: 'Xem điều khoản'
	String get viewTerms => 'Xem điều khoản';

	/// vi: 'Tôi đồng ý Chính sách riêng tư'
	String get agreePrivacy => 'Tôi đồng ý Chính sách riêng tư';

	/// vi: 'Xem chính sách'
	String get viewPrivacy => 'Xem chính sách';

	/// vi: 'Tạo tài khoản'
	String get submit => 'Tạo tài khoản';

	/// vi: 'Đang tạo tài khoản…'
	String get submitting => 'Đang tạo tài khoản…';

	/// vi: 'Nhập tên và đồng ý cả hai văn bản để tiếp tục'
	String get submitHint => 'Nhập tên và đồng ý cả hai văn bản để tiếp tục';
}

// Path: legal.terms
class Translations$legal$terms$vi {
	Translations$legal$terms$vi.internal(this._root);

	final Translations _root; // ignore: unused_field

	// Translations

	/// vi: 'Điều khoản sử dụng'
	String get title => 'Điều khoản sử dụng';

	List<dynamic> get sections => [
		Translations$legal$terms$sections$0$vi.internal(_root),
		Translations$legal$terms$sections$1$vi.internal(_root),
		Translations$legal$terms$sections$2$vi.internal(_root),
		Translations$legal$terms$sections$3$vi.internal(_root),
	];
}

// Path: legal.privacy
class Translations$legal$privacy$vi {
	Translations$legal$privacy$vi.internal(this._root);

	final Translations _root; // ignore: unused_field

	// Translations

	/// vi: 'Chính sách riêng tư'
	String get title => 'Chính sách riêng tư';

	List<dynamic> get sections => [
		Translations$legal$privacy$sections$0$vi.internal(_root),
		Translations$legal$privacy$sections$1$vi.internal(_root),
		Translations$legal$privacy$sections$2$vi.internal(_root),
		Translations$legal$privacy$sections$3$vi.internal(_root),
	];
}

// Path: onboarding.profile
class Translations$onboarding$profile$vi {
	Translations$onboarding$profile$vi.internal(this._root);

	final Translations _root; // ignore: unused_field

	// Translations

	/// vi: 'Hoàn thiện hồ sơ'
	String get title => 'Hoàn thiện hồ sơ';

	/// vi: 'Thông tin này giúp người chơi khác biết bạn trước khi vào cùng Flight.'
	String get lead => 'Thông tin này giúp người chơi khác biết bạn trước khi vào cùng Flight.';

	/// vi: 'Đang tải danh sách khu vực…'
	String get loadingAreas => 'Đang tải danh sách khu vực…';

	/// vi: 'Chọn ảnh đại diện'
	String get pickAvatar => 'Chọn ảnh đại diện';

	/// vi: 'Đổi ảnh'
	String get changeAvatar => 'Đổi ảnh';

	/// vi: 'Cắt ảnh đại diện'
	String get cropTitle => 'Cắt ảnh đại diện';

	/// vi: 'Xong'
	String get cropDone => 'Xong';

	/// vi: 'Hủy'
	String get cropCancel => 'Hủy';

	/// vi: 'Ảnh không bắt buộc. JPG, PNG hoặc WebP, tối đa 2 MB.'
	String get avatarHint => 'Ảnh không bắt buộc. JPG, PNG hoặc WebP, tối đa 2 MB.';

	/// vi: 'Khu vực bạn hay chơi'
	String get areaSection => 'Khu vực bạn hay chơi';

	/// vi: 'Chưa có khu vực nào. Bạn có thể bỏ trống và chọn sau.'
	String get noAreas => 'Chưa có khu vực nào. Bạn có thể bỏ trống và chọn sau.';

	/// vi: 'Handicap (không bắt buộc)'
	String get handicapLabel => 'Handicap (không bắt buộc)';

	/// vi: 'Ví dụ: 18.5'
	String get handicapPlaceholder => 'Ví dụ: 18.5';

	/// vi: 'Tự khai, không phải chỉ số chính thức. Từ 0 đến 54.'
	String get handicapHelper => 'Tự khai, không phải chỉ số chính thức. Từ 0 đến 54.';

	/// vi: 'Hoàn tất'
	String get submit => 'Hoàn tất';

	/// vi: 'Đang lưu…'
	String get submitting => 'Đang lưu…';

	/// vi: 'Chọn khu vực để tiếp tục'
	String get submitHint => 'Chọn khu vực để tiếp tục';
}

// Path: placeholder.flights
class Translations$placeholder$flights$vi {
	Translations$placeholder$flights$vi.internal(this._root);

	final Translations _root; // ignore: unused_field

	// Translations

	/// vi: 'Flight'
	String get title => 'Flight';

	/// vi: 'T11 · chiều 14/12 – trưa 16/12'
	String get task => 'T11 · chiều 14/12 – trưa 16/12';

	List<String> get items => [
		'Danh sách và lọc (ngày, sân, còn chỗ)',
		'Chi tiết Flight',
		'Tạo Flight',
		'Xin vào, Host duyệt hoặc từ chối, rút',
	];
}

// Path: placeholder.trips
class Translations$placeholder$trips$vi {
	Translations$placeholder$trips$vi.internal(this._root);

	final Translations _root; // ignore: unused_field

	// Translations

	/// vi: 'Chuyến của tôi'
	String get title => 'Chuyến của tôi';

	/// vi: 'T18 · 21/12'
	String get task => 'T18 · 21/12';

	List<String> get items => [
		'Sắp tới, Đã chơi, Đã hủy',
		'Hủy hoặc rút khỏi Flight',
		'Xác nhận đổi giờ',
		'Ghi nhận đã chơi',
	];
}

// Path: placeholder.notifications
class Translations$placeholder$notifications$vi {
	Translations$placeholder$notifications$vi.internal(this._root);

	final Translations _root; // ignore: unused_field

	// Translations

	/// vi: 'Thông báo'
	String get title => 'Thông báo';

	/// vi: 'T18 · 21/12'
	String get task => 'T18 · 21/12';

	List<String> get items => [
		'Hộp thông báo',
		'Đăng ký push token (cần development build)',
	];
}

// Path: placeholder.createFlight
class Translations$placeholder$createFlight$vi {
	Translations$placeholder$createFlight$vi.internal(this._root);

	final Translations _root; // ignore: unused_field

	// Translations

	/// vi: 'Tạo Flight'
	String get title => 'Tạo Flight';

	/// vi: 'T11 · 14/12 – 16/12'
	String get task => 'T11 · 14/12 – 16/12';

	/// vi: 'Sân: {{course}}'
	String course({required Object course}) => 'Sân: ${course}';

	List<String> get items => [
		'Chọn ngày giờ, số người, đối tượng',
		'Mở tuyển người chơi',
	];
}

// Path: validation.phone
class Translations$validation$phone$vi {
	Translations$validation$phone$vi.internal(this._root);

	final Translations _root; // ignore: unused_field

	// Translations

	/// vi: 'Số chưa đúng. Nhập số di động 10 số, ví dụ 0912 345 678.'
	String get INVALID => 'Số chưa đúng. Nhập số di động 10 số, ví dụ 0912 345 678.';
}

// Path: validation.handicap
class Translations$validation$handicap$vi {
	Translations$validation$handicap$vi.internal(this._root);

	final Translations _root; // ignore: unused_field

	// Translations

	/// vi: 'Handicap phải là số, ví dụ 18 hoặc 18.5.'
	String get NOT_NUMBER => 'Handicap phải là số, ví dụ 18 hoặc 18.5.';

	/// vi: 'Handicap chỉ có tối đa 1 chữ số thập phân.'
	String get PRECISION => 'Handicap chỉ có tối đa 1 chữ số thập phân.';

	/// vi: 'Handicap phải từ 0 đến 54.'
	String get RANGE => 'Handicap phải từ 0 đến 54.';
}

// Path: validation.avatar
class Translations$validation$avatar$vi {
	Translations$validation$avatar$vi.internal(this._root);

	final Translations _root; // ignore: unused_field

	// Translations

	/// vi: 'Ảnh tối đa 2 MB. Chọn ảnh khác hoặc cắt nhỏ hơn.'
	String get MAX_SIZE => 'Ảnh tối đa 2 MB. Chọn ảnh khác hoặc cắt nhỏ hơn.';

	/// vi: 'Chỉ nhận ảnh JPG, PNG hoặc WebP.'
	String get INVALID_TYPE => 'Chỉ nhận ảnh JPG, PNG hoặc WebP.';
}

// Path: errors.code
class Translations$errors$code$vi {
	Translations$errors$code$vi.internal(this._root);

	final Translations _root; // ignore: unused_field

	// Translations

	/// vi: 'Không kết nối được. Kiểm tra mạng rồi thử lại.'
	String get NETWORK => 'Không kết nối được. Kiểm tra mạng rồi thử lại.';

	/// vi: 'Yêu cầu chưa hợp lệ. Vui lòng thử lại.'
	String get BAD_REQUEST => 'Yêu cầu chưa hợp lệ. Vui lòng thử lại.';

	/// vi: 'Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.'
	String get UNAUTHENTICATED => 'Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.';

	/// vi: 'Bạn không có quyền thực hiện thao tác này.'
	String get FORBIDDEN => 'Bạn không có quyền thực hiện thao tác này.';

	/// vi: 'Không tìm thấy dữ liệu. Có thể nó đã bị xoá.'
	String get NOT_FOUND => 'Không tìm thấy dữ liệu. Có thể nó đã bị xoá.';

	/// vi: 'Thông tin chưa hợp lệ. Kiểm tra lại các ô đã nhập.'
	String get VALIDATION_FAILED => 'Thông tin chưa hợp lệ. Kiểm tra lại các ô đã nhập.';

	/// vi: 'Ngoài giới hạn sân cho phép.'
	String get OUT_OF_COURSE_LIMITS => 'Ngoài giới hạn sân cho phép.';

	/// vi: 'Flight đã đủ người.'
	String get FLIGHT_FULL => 'Flight đã đủ người.';

	/// vi: 'Bạn đã gửi yêu cầu này rồi.'
	String get ALREADY_REQUESTED => 'Bạn đã gửi yêu cầu này rồi.';

	/// vi: 'Host không thể xin vào Flight của chính mình.'
	String get HOST_CANNOT_JOIN => 'Host không thể xin vào Flight của chính mình.';

	/// vi: 'Flight đã ngừng nhận người.'
	String get RECRUITMENT_CLOSED => 'Flight đã ngừng nhận người.';

	/// vi: 'Sân hiện không nhận yêu cầu.'
	String get COURSE_UNAVAILABLE => 'Sân hiện không nhận yêu cầu.';

	/// vi: 'Trạng thái đã thay đổi. Kéo để tải lại rồi thử lại.'
	String get INVALID_STATE => 'Trạng thái đã thay đổi. Kéo để tải lại rồi thử lại.';

	/// vi: 'Flight vừa được người khác sửa. Tải lại rồi thử lại.'
	String get STALE_VERSION => 'Flight vừa được người khác sửa. Tải lại rồi thử lại.';

	/// vi: 'Bạn thao tác quá nhanh. Vui lòng thử lại sau.'
	String get RATE_LIMITED => 'Bạn thao tác quá nhanh. Vui lòng thử lại sau.';

	/// vi: 'Hệ thống đang gặp sự cố. Vui lòng thử lại sau.'
	String get INTERNAL_ERROR => 'Hệ thống đang gặp sự cố. Vui lòng thử lại sau.';
}

// Path: errors.rateLimited
class Translations$errors$rateLimited$vi {
	Translations$errors$rateLimited$vi.internal(this._root);

	final Translations _root; // ignore: unused_field

	// Translations

	/// vi: 'Bạn đã yêu cầu mã quá nhiều lần. Vui lòng thử lại sau.'
	String get otpRequest => 'Bạn đã yêu cầu mã quá nhiều lần. Vui lòng thử lại sau.';

	/// vi: 'Bạn đã nhập sai quá nhiều lần. Vui lòng yêu cầu mã mới.'
	String get otpVerify => 'Bạn đã nhập sai quá nhiều lần. Vui lòng yêu cầu mã mới.';
}

// Path: errors.field
class Translations$errors$field$vi {
	Translations$errors$field$vi.internal(this._root);

	final Translations _root; // ignore: unused_field

	// Translations
	late final Translations$errors$field$code$vi code = Translations$errors$field$code$vi.internal(_root);
	late final Translations$errors$field$phone$vi phone = Translations$errors$field$phone$vi.internal(_root);
	late final Translations$errors$field$displayName$vi displayName = Translations$errors$field$displayName$vi.internal(_root);
	late final Translations$errors$field$handicap$vi handicap = Translations$errors$field$handicap$vi.internal(_root);
	late final Translations$errors$field$file$vi file = Translations$errors$field$file$vi.internal(_root);
	late final Translations$errors$field$areaId$vi areaId = Translations$errors$field$areaId$vi.internal(_root);
}

// Path: course.detail.audience
class Translations$course$detail$audience$vi {
	Translations$course$detail$audience$vi.internal(this._root);

	final Translations _root; // ignore: unused_field

	// Translations

	/// vi: 'Lẻ ghép flight'
	String get single_join => 'Lẻ ghép flight';

	/// vi: 'Nhóm đủ người'
	String get full_group => 'Nhóm đủ người';
}

// Path: legal.terms.sections.0
class Translations$legal$terms$sections$0$vi {
	Translations$legal$terms$sections$0$vi.internal(this._root);

	final Translations _root; // ignore: unused_field

	// Translations

	/// vi: 'Bản tạm'
	String get heading => 'Bản tạm';

	/// vi: 'Đây là bản tạm (phiên bản {{version}}) dùng trong giai đoạn thử nghiệm. Văn bản chính thức sẽ được cập nhật trước khi mở rộng; khi đó app sẽ hỏi lại bạn.'
	String body({required Object version}) => 'Đây là bản tạm (phiên bản ${version}) dùng trong giai đoạn thử nghiệm. Văn bản chính thức sẽ được cập nhật trước khi mở rộng; khi đó app sẽ hỏi lại bạn.';
}

// Path: legal.terms.sections.1
class Translations$legal$terms$sections$1$vi {
	Translations$legal$terms$sections$1$vi.internal(this._root);

	final Translations _root; // ignore: unused_field

	// Translations

	/// vi: 'FlyGolf làm gì'
	String get heading => 'FlyGolf làm gì';

	/// vi: 'FlyGolf giúp golfer tìm sân, tạo hoặc xin vào Flight, và gửi yêu cầu giờ chơi tới sân. Sân tự xác nhận yêu cầu; FlyGolf không giữ chỗ thay sân.'
	String get body => 'FlyGolf giúp golfer tìm sân, tạo hoặc xin vào Flight, và gửi yêu cầu giờ chơi tới sân. Sân tự xác nhận yêu cầu; FlyGolf không giữ chỗ thay sân.';
}

// Path: legal.terms.sections.2
class Translations$legal$terms$sections$2$vi {
	Translations$legal$terms$sections$2$vi.internal(this._root);

	final Translations _root; // ignore: unused_field

	// Translations

	/// vi: 'Không có thanh toán trong app'
	String get heading => 'Không có thanh toán trong app';

	/// vi: 'FlyGolf không thu tiền, không nhận đặt cọc và không hoàn tiền. Giá hiển thị là giá tham khảo, kèm thời điểm cập nhật; giá cuối cùng do sân báo.'
	String get body => 'FlyGolf không thu tiền, không nhận đặt cọc và không hoàn tiền. Giá hiển thị là giá tham khảo, kèm thời điểm cập nhật; giá cuối cùng do sân báo.';
}

// Path: legal.terms.sections.3
class Translations$legal$terms$sections$3$vi {
	Translations$legal$terms$sections$3$vi.internal(this._root);

	final Translations _root; // ignore: unused_field

	// Translations

	/// vi: 'Ứng xử'
	String get heading => 'Ứng xử';

	/// vi: 'Bạn chịu trách nhiệm về thông tin mình đăng. Hành vi quấy rối, spam hoặc gian lận có thể bị báo cáo, chặn và khoá tài khoản.'
	String get body => 'Bạn chịu trách nhiệm về thông tin mình đăng. Hành vi quấy rối, spam hoặc gian lận có thể bị báo cáo, chặn và khoá tài khoản.';
}

// Path: legal.privacy.sections.0
class Translations$legal$privacy$sections$0$vi {
	Translations$legal$privacy$sections$0$vi.internal(this._root);

	final Translations _root; // ignore: unused_field

	// Translations

	/// vi: 'Bản tạm'
	String get heading => 'Bản tạm';

	/// vi: 'Đây là bản tạm (phiên bản {{version}}) dùng trong giai đoạn thử nghiệm. Văn bản chính thức sẽ được cập nhật trước khi mở rộng.'
	String body({required Object version}) => 'Đây là bản tạm (phiên bản ${version}) dùng trong giai đoạn thử nghiệm. Văn bản chính thức sẽ được cập nhật trước khi mở rộng.';
}

// Path: legal.privacy.sections.1
class Translations$legal$privacy$sections$1$vi {
	Translations$legal$privacy$sections$1$vi.internal(this._root);

	final Translations _root; // ignore: unused_field

	// Translations

	/// vi: 'Thông tin chúng tôi lưu'
	String get heading => 'Thông tin chúng tôi lưu';

	/// vi: 'Số điện thoại để đăng nhập; tên, ảnh, khu vực và handicap tự khai trong hồ sơ; các Flight và yêu cầu sân bạn tạo. FlyGolf không thu giấy tờ tùy thân.'
	String get body => 'Số điện thoại để đăng nhập; tên, ảnh, khu vực và handicap tự khai trong hồ sơ; các Flight và yêu cầu sân bạn tạo. FlyGolf không thu giấy tờ tùy thân.';
}

// Path: legal.privacy.sections.2
class Translations$legal$privacy$sections$2$vi {
	Translations$legal$privacy$sections$2$vi.internal(this._root);

	final Translations _root; // ignore: unused_field

	// Translations

	/// vi: 'Số điện thoại của bạn'
	String get heading => 'Số điện thoại của bạn';

	/// vi: 'Số điện thoại được ẩn. Chỉ thành viên đã được duyệt trong cùng Flight thấy số của bạn, và chỉ khi bạn bật chia sẻ trong mục Hồ sơ.'
	String get body => 'Số điện thoại được ẩn. Chỉ thành viên đã được duyệt trong cùng Flight thấy số của bạn, và chỉ khi bạn bật chia sẻ trong mục Hồ sơ.';
}

// Path: legal.privacy.sections.3
class Translations$legal$privacy$sections$3$vi {
	Translations$legal$privacy$sections$3$vi.internal(this._root);

	final Translations _root; // ignore: unused_field

	// Translations

	/// vi: 'Xoá tài khoản'
	String get heading => 'Xoá tài khoản';

	/// vi: 'Bạn có thể yêu cầu xoá tài khoản trong mục Hồ sơ. FlyGolf xử lý trong 7 ngày.'
	String get body => 'Bạn có thể yêu cầu xoá tài khoản trong mục Hồ sơ. FlyGolf xử lý trong 7 ngày.';
}

// Path: errors.field.code
class Translations$errors$field$code$vi {
	Translations$errors$field$code$vi.internal(this._root);

	final Translations _root; // ignore: unused_field

	// Translations

	/// vi: 'Mã OTP không đúng.'
	String get INVALID => 'Mã OTP không đúng.';

	/// vi: 'Mã OTP đã hết hạn. Vui lòng gửi lại mã.'
	String get EXPIRED => 'Mã OTP đã hết hạn. Vui lòng gửi lại mã.';
}

// Path: errors.field.phone
class Translations$errors$field$phone$vi {
	Translations$errors$field$phone$vi.internal(this._root);

	final Translations _root; // ignore: unused_field

	// Translations

	/// vi: 'Số chưa đúng. Nhập số di động 10 số, ví dụ 0912 345 678.'
	String get INVALID => 'Số chưa đúng. Nhập số di động 10 số, ví dụ 0912 345 678.';
}

// Path: errors.field.displayName
class Translations$errors$field$displayName$vi {
	Translations$errors$field$displayName$vi.internal(this._root);

	final Translations _root; // ignore: unused_field

	// Translations

	/// vi: 'Nhập tên hiển thị.'
	String get REQUIRED => 'Nhập tên hiển thị.';

	/// vi: 'Tên quá dài.'
	String get MAX => 'Tên quá dài.';
}

// Path: errors.field.handicap
class Translations$errors$field$handicap$vi {
	Translations$errors$field$handicap$vi.internal(this._root);

	final Translations _root; // ignore: unused_field

	// Translations

	/// vi: 'Handicap phải là số, ví dụ 18 hoặc 18.5.'
	String get INVALID => 'Handicap phải là số, ví dụ 18 hoặc 18.5.';

	/// vi: 'Handicap chỉ có tối đa 1 chữ số thập phân.'
	String get PRECISION => 'Handicap chỉ có tối đa 1 chữ số thập phân.';

	/// vi: 'Handicap phải từ 0 đến 54.'
	String get RANGE => 'Handicap phải từ 0 đến 54.';
}

// Path: errors.field.file
class Translations$errors$field$file$vi {
	Translations$errors$field$file$vi.internal(this._root);

	final Translations _root; // ignore: unused_field

	// Translations

	/// vi: 'Chọn một ảnh.'
	String get REQUIRED => 'Chọn một ảnh.';

	/// vi: 'Ảnh tối đa 2 MB. Chọn ảnh khác hoặc cắt nhỏ hơn.'
	String get MAX_SIZE => 'Ảnh tối đa 2 MB. Chọn ảnh khác hoặc cắt nhỏ hơn.';

	/// vi: 'Chỉ nhận ảnh JPG, PNG hoặc WebP.'
	String get INVALID_TYPE => 'Chỉ nhận ảnh JPG, PNG hoặc WebP.';
}

// Path: errors.field.areaId
class Translations$errors$field$areaId$vi {
	Translations$errors$field$areaId$vi.internal(this._root);

	final Translations _root; // ignore: unused_field

	// Translations

	/// vi: 'Khu vực không hợp lệ. Chọn lại khu vực.'
	String get INVALID => 'Khu vực không hợp lệ. Chọn lại khu vực.';

	/// vi: 'Khu vực không còn. Chọn khu vực khác.'
	String get NOT_FOUND => 'Khu vực không còn. Chọn khu vực khác.';
}

/// The flat map containing all translations for locale <vi>.
/// Only for edge cases! For simple maps, use the map function of this library.
///
/// The Dart AOT compiler has issues with very large switch statements,
/// so the map is split into smaller functions (512 entries each).
extension on Translations {
	dynamic _flatMapFunction(String path) {
		return switch (path) {
			'common.back' => 'Quay lại',
			'common.retry' => 'Thử lại',
			'common.retrying' => 'Đang thử lại…',
			'common.loading' => 'Đang tải…',
			'common.processing' => 'Đang xử lý…',
			'common.required' => 'Bắt buộc',
			'common.signOut' => 'Đăng xuất',
			'common.signingOut' => 'Đang đăng xuất…',
			'language.label' => 'Ngôn ngữ',
			'language.vi' => 'Tiếng Việt',
			'language.en' => 'English',
			'boot.loading' => 'Đang mở FlyGolf…',
			'boot.errorTitle' => 'Chưa mở được tài khoản',
			'screenState.errorTitle' => 'Chưa tải được',
			'statusTag.a11y' => ({required Object label}) => 'Trạng thái: ${label}',
			'statusTag.flight.draft' => 'Nháp',
			'statusTag.flight.recruiting' => 'Đang tuyển',
			'statusTag.flight.ready' => 'Đủ người',
			'statusTag.flight.confirmed' => 'Sân đã xác nhận',
			'statusTag.flight.completed' => 'Đã chơi',
			'statusTag.flight.cancelled' => 'Đã hủy',
			'statusTag.courseRequest.pending' => 'Chờ sân xác nhận',
			'statusTag.courseRequest.confirmed' => 'Sân đã xác nhận',
			'statusTag.courseRequest.rejected' => 'Sân từ chối',
			'statusTag.courseRequest.change_requested' => 'Sân đề xuất giờ khác',
			'statusTag.courseRequest.cancelled' => 'Đã hủy yêu cầu',
			'statusTag.course.active' => 'Hoạt động',
			'statusTag.course.limited' => 'Hoạt động giới hạn',
			'statusTag.course.closed' => 'Tạm đóng',
			'dataSource.partner' => 'Đối tác sân',
			'dataSource.admin' => 'FlyGolf nhập',
			'dataSource.directory' => 'Thông tin danh bạ',
			'dataSource.platform_default' => 'Mặc định của FlyGolf',
			'weekday.mon' => 'T2',
			'weekday.tue' => 'T3',
			'weekday.wed' => 'T4',
			'weekday.thu' => 'T5',
			'weekday.fri' => 'T6',
			'weekday.sat' => 'T7',
			'weekday.sun' => 'CN',
			'explore.title' => 'Khám phá sân',
			'explore.searchLabel' => 'Tìm sân',
			'explore.searchPlaceholder' => 'Tìm theo tên sân',
			'explore.clearSearch' => 'Xoá từ khoá',
			'explore.areaFilter' => 'Lọc theo khu vực',
			'explore.allAreas' => 'Tất cả',
			'explore.emptyTitle' => 'Không tìm thấy sân phù hợp',
			'explore.emptyQueryArea' => ({required Object query, required Object area}) => 'Không có sân nào tên "${query}" ở ${area}. Thử bỏ lọc khu vực hoặc đổi từ khoá.',
			'explore.emptyQuery' => ({required Object query}) => 'Không có sân nào tên "${query}". Thử đổi từ khoá.',
			'explore.emptyArea' => ({required Object area}) => 'Chưa có sân nào ở ${area}.',
			'explore.emptyAll' => 'Chưa có sân nào được công bố.',
			'explore.showAllAreas' => 'Xem tất cả khu vực',
			'explore.loadError' => 'Không tải được danh sách sân',
			'explore.loadMoreError' => 'Chưa tải thêm được. Chạm để thử lại.',
			'course.areaHoles' => ({required Object area, required Object holes}) => '${area} · ${holes} hố',
			'course.holes' => ({required Object holes}) => '${holes} hố',
			'course.verified' => 'Đối tác đã xác minh',
			'course.directory' => 'Thông tin danh bạ',
			'course.maintenanceSoon' => 'Có lịch bảo trì trong 7 ngày tới',
			'course.priceFrom' => 'Giá tham khảo từ',
			'course.perPerson' => '/người',
			'course.noPrice' => 'Chưa có giá tham khảo',
			'course.updatedAt' => ({required Object time, required Object source}) => 'Cập nhật lúc ${time} · ${source}',
			'course.statusUpdatedAt' => ({required Object time}) => 'Tình trạng cập nhật lúc ${time}',
			'course.statusUpdatedAtSource' => ({required Object time, required Object source}) => 'Tình trạng cập nhật lúc ${time} · ${source}',
			'course.detail.title' => 'Chi tiết sân',
			'course.detail.photo' => ({required Object name}) => 'Ảnh sân ${name}',
			'course.detail.noPhoto' => 'Sân chưa có ảnh',
			'course.detail.openingHours' => 'Giờ hoạt động',
			'course.detail.noOpeningHours' => 'Chưa có giờ hoạt động',
			'course.detail.contact' => 'Liên hệ',
			'course.detail.call' => ({required Object phone}) => 'Gọi ${phone}',
			'course.detail.callError' => 'Không mở được trình gọi điện.',
			'course.detail.directions' => 'Chỉ đường',
			'course.detail.directionsHint' => 'Mở ứng dụng bản đồ',
			'course.detail.directionsError' => 'Không mở được ứng dụng bản đồ.',
			'course.detail.intakeTitle' => 'Khung giờ nhận yêu cầu',
			'course.detail.intakeNote' => 'Sân xác nhận theo yêu cầu, không phải đặt chỗ ngay.',
			'course.detail.maintenanceTitle' => 'Bảo trì',
			'course.detail.maintenanceRange' => ({required Object from, required Object to}) => '${from} – ${to}',
			'course.detail.maintenanceFrom' => ({required Object from}) => 'Từ ${from}',
			'course.detail.closedTitle' => 'Sân tạm đóng cửa',
			'course.detail.unverifiedNote' => 'Sân chưa có đối tác trên FlyGolf. Thông tin có thể chưa mới; yêu cầu sân sẽ được FlyGolf liên hệ giúp.',
			'course.detail.pricesTitle' => 'Giá và điều kiện tham khảo',
			'course.detail.noPrices' => 'Sân chưa có giá và điều kiện tham khảo.',
			'course.detail.audience.single_join' => 'Lẻ ghép flight',
			'course.detail.audience.full_group' => 'Nhóm đủ người',
			'course.detail.price' => 'Giá tham khảo',
			'course.detail.pricePerPerson' => ({required Object price}) => '${price}/người',
			'course.detail.players' => 'Số người',
			'course.detail.playersRange' => ({required Object min, required Object max}) => '${min}–${max} người, kể cả Host',
			'course.detail.eligibility' => 'Điều kiện',
			'course.detail.cancellation' => 'Hủy',
			'course.detail.none' => 'Không có',
			'course.detail.configUpdatedAt' => ({required Object time, required Object source}) => 'Cập nhật lúc ${time} · ${source} · Không phải giá cam kết',
			'course.detail.createFlight' => 'Tạo Flight ở sân này',
			'course.detail.closedNoFlight' => 'Sân đang tạm đóng nên chưa tạo Flight được.',
			'course.detail.notFoundTitle' => 'Sân này không còn hiển thị',
			'course.detail.notFoundBody' => 'Sân có thể đã bị ẩn khỏi danh bạ.',
			'course.detail.backToExplore' => 'Quay lại Khám phá',
			'course.detail.loadError' => 'Không tải được thông tin sân',
			'tabs.index' => 'Khám phá',
			'tabs.flights' => 'Flight',
			'tabs.trips' => 'Chuyến',
			'tabs.notifications' => 'Thông báo',
			'tabs.profile' => 'Hồ sơ',
			'auth.login.title' => 'Chào mừng đến FlyGolf',
			'auth.login.lead' => 'Đăng nhập bằng số điện thoại. Chúng tôi gửi mã 6 số để xác nhận, không cần mật khẩu.',
			'auth.login.phoneLabel' => 'Số điện thoại',
			'auth.login.phoneHelper' => 'Số di động Việt Nam',
			'auth.login.submit' => 'Nhận mã OTP',
			'auth.login.submitting' => 'Đang gửi mã…',
			'auth.otp.title' => 'Nhập mã xác nhận',
			'auth.otp.sentTo' => ({required Object phone}) => 'Mã 6 số đã gửi đến ${phone}.',
			'auth.otp.a11yInput' => ({required Object count}) => 'Mã OTP 6 số, đã nhập ${count} số',
			'auth.otp.verifying' => 'Đang xác nhận…',
			'auth.otp.resendIn' => ({required Object time}) => 'Gửi lại mã sau ${time}',
			'auth.otp.resend' => 'Gửi lại mã',
			'auth.otp.resending' => 'Đang gửi…',
			'auth.otp.changePhone' => 'Đổi số điện thoại',
			'auth.register.title' => 'Tạo tài khoản',
			'auth.register.lead' => 'Số này chưa có tài khoản FlyGolf. Cho chúng tôi biết tên của bạn để tạo tài khoản.',
			'auth.register.nameLabel' => 'Tên hiển thị',
			'auth.register.namePlaceholder' => 'Ví dụ: Nguyễn Văn An',
			'auth.register.nameHelper' => 'Thành viên trong Flight thấy tên này.',
			'auth.register.nameTooLong' => ({required Object max}) => 'Tên tối đa ${max} ký tự.',
			'auth.register.termsSection' => 'Điều khoản',
			'auth.register.agreeTerms' => 'Tôi đồng ý Điều khoản sử dụng',
			'auth.register.viewTerms' => 'Xem điều khoản',
			'auth.register.agreePrivacy' => 'Tôi đồng ý Chính sách riêng tư',
			'auth.register.viewPrivacy' => 'Xem chính sách',
			'auth.register.submit' => 'Tạo tài khoản',
			'auth.register.submitting' => 'Đang tạo tài khoản…',
			'auth.register.submitHint' => 'Nhập tên và đồng ý cả hai văn bản để tiếp tục',
			'legal.version' => ({required Object version}) => 'Phiên bản ${version}',
			'legal.terms.title' => 'Điều khoản sử dụng',
			'legal.terms.sections.0.heading' => 'Bản tạm',
			'legal.terms.sections.0.body' => ({required Object version}) => 'Đây là bản tạm (phiên bản ${version}) dùng trong giai đoạn thử nghiệm. Văn bản chính thức sẽ được cập nhật trước khi mở rộng; khi đó app sẽ hỏi lại bạn.',
			'legal.terms.sections.1.heading' => 'FlyGolf làm gì',
			'legal.terms.sections.1.body' => 'FlyGolf giúp golfer tìm sân, tạo hoặc xin vào Flight, và gửi yêu cầu giờ chơi tới sân. Sân tự xác nhận yêu cầu; FlyGolf không giữ chỗ thay sân.',
			'legal.terms.sections.2.heading' => 'Không có thanh toán trong app',
			'legal.terms.sections.2.body' => 'FlyGolf không thu tiền, không nhận đặt cọc và không hoàn tiền. Giá hiển thị là giá tham khảo, kèm thời điểm cập nhật; giá cuối cùng do sân báo.',
			'legal.terms.sections.3.heading' => 'Ứng xử',
			'legal.terms.sections.3.body' => 'Bạn chịu trách nhiệm về thông tin mình đăng. Hành vi quấy rối, spam hoặc gian lận có thể bị báo cáo, chặn và khoá tài khoản.',
			'legal.privacy.title' => 'Chính sách riêng tư',
			'legal.privacy.sections.0.heading' => 'Bản tạm',
			'legal.privacy.sections.0.body' => ({required Object version}) => 'Đây là bản tạm (phiên bản ${version}) dùng trong giai đoạn thử nghiệm. Văn bản chính thức sẽ được cập nhật trước khi mở rộng.',
			'legal.privacy.sections.1.heading' => 'Thông tin chúng tôi lưu',
			'legal.privacy.sections.1.body' => 'Số điện thoại để đăng nhập; tên, ảnh, khu vực và handicap tự khai trong hồ sơ; các Flight và yêu cầu sân bạn tạo. FlyGolf không thu giấy tờ tùy thân.',
			'legal.privacy.sections.2.heading' => 'Số điện thoại của bạn',
			'legal.privacy.sections.2.body' => 'Số điện thoại được ẩn. Chỉ thành viên đã được duyệt trong cùng Flight thấy số của bạn, và chỉ khi bạn bật chia sẻ trong mục Hồ sơ.',
			'legal.privacy.sections.3.heading' => 'Xoá tài khoản',
			'legal.privacy.sections.3.body' => 'Bạn có thể yêu cầu xoá tài khoản trong mục Hồ sơ. FlyGolf xử lý trong 7 ngày.',
			'onboarding.profile.title' => 'Hoàn thiện hồ sơ',
			'onboarding.profile.lead' => 'Thông tin này giúp người chơi khác biết bạn trước khi vào cùng Flight.',
			'onboarding.profile.loadingAreas' => 'Đang tải danh sách khu vực…',
			'onboarding.profile.pickAvatar' => 'Chọn ảnh đại diện',
			'onboarding.profile.changeAvatar' => 'Đổi ảnh',
			'onboarding.profile.cropTitle' => 'Cắt ảnh đại diện',
			'onboarding.profile.cropDone' => 'Xong',
			'onboarding.profile.cropCancel' => 'Hủy',
			'onboarding.profile.avatarHint' => 'Ảnh không bắt buộc. JPG, PNG hoặc WebP, tối đa 2 MB.',
			'onboarding.profile.areaSection' => 'Khu vực bạn hay chơi',
			'onboarding.profile.noAreas' => 'Chưa có khu vực nào. Bạn có thể bỏ trống và chọn sau.',
			'onboarding.profile.handicapLabel' => 'Handicap (không bắt buộc)',
			'onboarding.profile.handicapPlaceholder' => 'Ví dụ: 18.5',
			'onboarding.profile.handicapHelper' => 'Tự khai, không phải chỉ số chính thức. Từ 0 đến 54.',
			'onboarding.profile.submit' => 'Hoàn tất',
			'onboarding.profile.submitting' => 'Đang lưu…',
			'onboarding.profile.submitHint' => 'Chọn khu vực để tiếp tục',
			'profile.title' => 'Hồ sơ',
			'profile.area' => ({required Object area}) => 'Khu vực: ${area}',
			'profile.handicap' => ({required Object value}) => 'Handicap tự khai: ${value}',
			'profile.devKit' => 'Bộ component (dev)',
			'profile.todo.0' => 'Sửa hồ sơ',
			'profile.todo.1' => 'Chia sẻ số điện thoại',
			'profile.todo.2' => 'Danh sách đã chặn',
			'profile.todo.3' => 'Yêu cầu xóa tài khoản',
			'placeholder.flights.title' => 'Flight',
			'placeholder.flights.task' => 'T11 · chiều 14/12 – trưa 16/12',
			'placeholder.flights.items.0' => 'Danh sách và lọc (ngày, sân, còn chỗ)',
			'placeholder.flights.items.1' => 'Chi tiết Flight',
			'placeholder.flights.items.2' => 'Tạo Flight',
			'placeholder.flights.items.3' => 'Xin vào, Host duyệt hoặc từ chối, rút',
			'placeholder.trips.title' => 'Chuyến của tôi',
			'placeholder.trips.task' => 'T18 · 21/12',
			'placeholder.trips.items.0' => 'Sắp tới, Đã chơi, Đã hủy',
			'placeholder.trips.items.1' => 'Hủy hoặc rút khỏi Flight',
			'placeholder.trips.items.2' => 'Xác nhận đổi giờ',
			'placeholder.trips.items.3' => 'Ghi nhận đã chơi',
			'placeholder.notifications.title' => 'Thông báo',
			'placeholder.notifications.task' => 'T18 · 21/12',
			'placeholder.notifications.items.0' => 'Hộp thông báo',
			'placeholder.notifications.items.1' => 'Đăng ký push token (cần development build)',
			'placeholder.createFlight.title' => 'Tạo Flight',
			'placeholder.createFlight.task' => 'T11 · 14/12 – 16/12',
			'placeholder.createFlight.course' => ({required Object course}) => 'Sân: ${course}',
			'placeholder.createFlight.items.0' => 'Chọn ngày giờ, số người, đối tượng',
			'placeholder.createFlight.items.1' => 'Mở tuyển người chơi',
			'validation.phone.INVALID' => 'Số chưa đúng. Nhập số di động 10 số, ví dụ 0912 345 678.',
			'validation.handicap.NOT_NUMBER' => 'Handicap phải là số, ví dụ 18 hoặc 18.5.',
			'validation.handicap.PRECISION' => 'Handicap chỉ có tối đa 1 chữ số thập phân.',
			'validation.handicap.RANGE' => 'Handicap phải từ 0 đến 54.',
			'validation.avatar.MAX_SIZE' => 'Ảnh tối đa 2 MB. Chọn ảnh khác hoặc cắt nhỏ hơn.',
			'validation.avatar.INVALID_TYPE' => 'Chỉ nhận ảnh JPG, PNG hoặc WebP.',
			'errors.unknown' => 'Có lỗi xảy ra. Vui lòng thử lại.',
			'errors.code.NETWORK' => 'Không kết nối được. Kiểm tra mạng rồi thử lại.',
			'errors.code.BAD_REQUEST' => 'Yêu cầu chưa hợp lệ. Vui lòng thử lại.',
			'errors.code.UNAUTHENTICATED' => 'Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.',
			'errors.code.FORBIDDEN' => 'Bạn không có quyền thực hiện thao tác này.',
			'errors.code.NOT_FOUND' => 'Không tìm thấy dữ liệu. Có thể nó đã bị xoá.',
			'errors.code.VALIDATION_FAILED' => 'Thông tin chưa hợp lệ. Kiểm tra lại các ô đã nhập.',
			'errors.code.OUT_OF_COURSE_LIMITS' => 'Ngoài giới hạn sân cho phép.',
			'errors.code.FLIGHT_FULL' => 'Flight đã đủ người.',
			'errors.code.ALREADY_REQUESTED' => 'Bạn đã gửi yêu cầu này rồi.',
			'errors.code.HOST_CANNOT_JOIN' => 'Host không thể xin vào Flight của chính mình.',
			'errors.code.RECRUITMENT_CLOSED' => 'Flight đã ngừng nhận người.',
			'errors.code.COURSE_UNAVAILABLE' => 'Sân hiện không nhận yêu cầu.',
			'errors.code.INVALID_STATE' => 'Trạng thái đã thay đổi. Kéo để tải lại rồi thử lại.',
			'errors.code.STALE_VERSION' => 'Flight vừa được người khác sửa. Tải lại rồi thử lại.',
			'errors.code.RATE_LIMITED' => 'Bạn thao tác quá nhanh. Vui lòng thử lại sau.',
			'errors.code.INTERNAL_ERROR' => 'Hệ thống đang gặp sự cố. Vui lòng thử lại sau.',
			'errors.rateLimited.otpRequest' => 'Bạn đã yêu cầu mã quá nhiều lần. Vui lòng thử lại sau.',
			'errors.rateLimited.otpVerify' => 'Bạn đã nhập sai quá nhiều lần. Vui lòng yêu cầu mã mới.',
			'errors.field.code.INVALID' => 'Mã OTP không đúng.',
			'errors.field.code.EXPIRED' => 'Mã OTP đã hết hạn. Vui lòng gửi lại mã.',
			'errors.field.phone.INVALID' => 'Số chưa đúng. Nhập số di động 10 số, ví dụ 0912 345 678.',
			'errors.field.displayName.REQUIRED' => 'Nhập tên hiển thị.',
			'errors.field.displayName.MAX' => 'Tên quá dài.',
			'errors.field.handicap.INVALID' => 'Handicap phải là số, ví dụ 18 hoặc 18.5.',
			'errors.field.handicap.PRECISION' => 'Handicap chỉ có tối đa 1 chữ số thập phân.',
			'errors.field.handicap.RANGE' => 'Handicap phải từ 0 đến 54.',
			'errors.field.file.REQUIRED' => 'Chọn một ảnh.',
			'errors.field.file.MAX_SIZE' => 'Ảnh tối đa 2 MB. Chọn ảnh khác hoặc cắt nhỏ hơn.',
			'errors.field.file.INVALID_TYPE' => 'Chỉ nhận ảnh JPG, PNG hoặc WebP.',
			'errors.field.areaId.INVALID' => 'Khu vực không hợp lệ. Chọn lại khu vực.',
			'errors.field.areaId.NOT_FOUND' => 'Khu vực không còn. Chọn khu vực khác.',
			_ => null,
		};
	}
}
