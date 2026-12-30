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
	late final Translations$flights$vi flights = Translations$flights$vi.internal(_root);
	late final Translations$flight$vi flight = Translations$flight$vi.internal(_root);
	late final Translations$createFlight$vi createFlight = Translations$createFlight$vi.internal(_root);
	late final Translations$purpose$vi purpose = Translations$purpose$vi.internal(_root);
	late final Translations$tabs$vi tabs = Translations$tabs$vi.internal(_root);
	late final Translations$auth$vi auth = Translations$auth$vi.internal(_root);
	late final Translations$legal$vi legal = Translations$legal$vi.internal(_root);
	late final Translations$onboarding$vi onboarding = Translations$onboarding$vi.internal(_root);
	late final Translations$profile$vi profile = Translations$profile$vi.internal(_root);
	late final Translations$placeholder$vi placeholder = Translations$placeholder$vi.internal(_root);
	late final Translations$validation$vi validation = Translations$validation$vi.internal(_root);
	late final Translations$errors$vi errors = Translations$errors$vi.internal(_root);
	late final Translations$notifications$vi notifications = Translations$notifications$vi.internal(_root);
	late final Translations$trips$vi trips = Translations$trips$vi.internal(_root);
	late final Translations$attendance$vi attendance = Translations$attendance$vi.internal(_root);
	late final Translations$moderation$vi moderation = Translations$moderation$vi.internal(_root);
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

// Path: flights
class Translations$flights$vi {
	Translations$flights$vi.internal(this._root);

	final Translations _root; // ignore: unused_field

	// Translations

	/// vi: 'Flight'
	String get title => 'Flight';

	/// vi: 'Tạo Flight'
	String get create => 'Tạo Flight';

	late final Translations$flights$filter$vi filter = Translations$flights$filter$vi.internal(_root);
	late final Translations$flights$card$vi card = Translations$flights$card$vi.internal(_root);

	/// vi: 'Chưa có Flight phù hợp'
	String get emptyTitle => 'Chưa có Flight phù hợp';

	/// vi: 'Thử bỏ bớt bộ lọc, hoặc tự tạo Flight.'
	String get emptyFiltered => 'Thử bỏ bớt bộ lọc, hoặc tự tạo Flight.';

	/// vi: 'Chưa có Flight nào đang tuyển. Tạo Flight đầu tiên để rủ bạn chơi.'
	String get emptyAll => 'Chưa có Flight nào đang tuyển. Tạo Flight đầu tiên để rủ bạn chơi.';

	/// vi: 'Bỏ lọc'
	String get clearFilters => 'Bỏ lọc';

	/// vi: 'Chưa tải thêm được.'
	String get loadMoreError => 'Chưa tải thêm được.';

	late final Translations$flights$atCourse$vi atCourse = Translations$flights$atCourse$vi.internal(_root);
}

// Path: flight
class Translations$flight$vi {
	Translations$flight$vi.internal(this._root);

	final Translations _root; // ignore: unused_field

	// Translations

	/// vi: 'Chi tiết Flight'
	String get title => 'Chi tiết Flight';

	/// vi: 'Không tìm thấy Flight'
	String get notFoundTitle => 'Không tìm thấy Flight';

	/// vi: 'Flight không còn hoặc bạn không xem được.'
	String get notFound => 'Flight không còn hoặc bạn không xem được.';

	/// vi: 'Giờ dự kiến; sân chưa xác nhận'
	String get teeTimeEstimated => 'Giờ dự kiến; sân chưa xác nhận';

	/// vi: 'Giờ sân đã xác nhận'
	String get teeTimeConfirmed => 'Giờ sân đã xác nhận';

	late final Translations$flight$info$vi info = Translations$flight$info$vi.internal(_root);
	late final Translations$flight$banner$vi banner = Translations$flight$banner$vi.internal(_root);
	late final Translations$flight$requests$vi requests = Translations$flight$requests$vi.internal(_root);
	late final Translations$flight$members$vi members = Translations$flight$members$vi.internal(_root);
	late final Translations$flight$action$vi action = Translations$flight$action$vi.internal(_root);
	late final Translations$flight$join$vi join = Translations$flight$join$vi.internal(_root);
	late final Translations$flight$cancelRequest$vi cancelRequest = Translations$flight$cancelRequest$vi.internal(_root);
	late final Translations$flight$withdraw$vi withdraw = Translations$flight$withdraw$vi.internal(_root);
	late final Translations$flight$close$vi close = Translations$flight$close$vi.internal(_root);
	late final Translations$flight$reopen$vi reopen = Translations$flight$reopen$vi.internal(_root);
	late final Translations$flight$cancel$vi cancel = Translations$flight$cancel$vi.internal(_root);
	late final Translations$flight$courseRequest$vi courseRequest = Translations$flight$courseRequest$vi.internal(_root);
}

// Path: createFlight
class Translations$createFlight$vi {
	Translations$createFlight$vi.internal(this._root);

	final Translations _root; // ignore: unused_field

	// Translations

	/// vi: 'Tạo Flight'
	String get title => 'Tạo Flight';

	/// vi: 'Sửa Flight'
	String get editTitle => 'Sửa Flight';

	/// vi: 'Sân'
	String get course => 'Sân';

	/// vi: 'Chọn sân'
	String get pickCourse => 'Chọn sân';

	/// vi: 'Sân đang tạm đóng, chưa tạo Flight được.'
	String get courseClosed => 'Sân đang tạm đóng, chưa tạo Flight được.';

	/// vi: 'Ngày chơi'
	String get date => 'Ngày chơi';

	/// vi: 'Giờ dự kiến'
	String get time => 'Giờ dự kiến';

	/// vi: 'Sân nhận yêu cầu {{windows}}'
	String intake({required Object windows}) => 'Sân nhận yêu cầu ${windows}';

	/// vi: 'Sân chưa công bố khung giờ nhận yêu cầu ngày này.'
	String get noIntake => 'Sân chưa công bố khung giờ nhận yêu cầu ngày này.';

	/// vi: 'Đối tượng'
	String get audience => 'Đối tượng';

	/// vi: 'Số chỗ (kể cả bạn)'
	String get capacity => 'Số chỗ (kể cả bạn)';

	/// vi: 'Tối thiểu để chơi'
	String get minPlayers => 'Tối thiểu để chơi';

	/// vi: 'Số người đi cùng bạn'
	String get companions => 'Số người đi cùng bạn';

	/// vi: 'Người bạn rủ sẵn, không cần xin vào.'
	String get companionsHint => 'Người bạn rủ sẵn, không cần xin vào.';

	/// vi: 'Sân cho phép {{min}}–{{max}} người'
	String courseLimits({required Object min, required Object max}) => 'Sân cho phép ${min}–${max} người';

	/// vi: 'Giảm {{label}}'
	String decrease({required Object label}) => 'Giảm ${label}';

	/// vi: 'Tăng {{label}}'
	String increase({required Object label}) => 'Tăng ${label}';

	/// vi: 'Hạn tuyển'
	String get deadline => 'Hạn tuyển';

	/// vi: 'Sau hạn này Flight không nhận thêm người.'
	String get deadlineHint => 'Sau hạn này Flight không nhận thêm người.';

	/// vi: 'Mục đích'
	String get purpose => 'Mục đích';

	/// vi: 'Mô tả (không bắt buộc)'
	String get description => 'Mô tả (không bắt buộc)';

	/// vi: 'Ví dụ: chơi vui, đi bộ, không cá cược'
	String get descriptionHint => 'Ví dụ: chơi vui, đi bộ, không cá cược';

	/// vi: 'Thông tin sân'
	String get courseInfo => 'Thông tin sân';

	/// vi: 'Điều kiện'
	String get conditions => 'Điều kiện';

	/// vi: 'Chính sách hủy'
	String get cancelPolicy => 'Chính sách hủy';

	/// vi: 'Tạo Flight'
	String get submit => 'Tạo Flight';

	/// vi: 'Lưu thay đổi'
	String get save => 'Lưu thay đổi';

	/// vi: 'Đã tạo Flight.'
	String get created => 'Đã tạo Flight.';

	/// vi: 'Đã lưu thay đổi.'
	String get saved => 'Đã lưu thay đổi.';

	/// vi: 'Chưa có thay đổi nào.'
	String get noChanges => 'Chưa có thay đổi nào.';

	/// vi: 'Đổi sân, đổi ngày hoặc dời giờ quá {{minutes}} phút là đổi lịch: thành viên sẽ được báo lịch mới.'
	String scheduleNote({required Object minutes}) => 'Đổi sân, đổi ngày hoặc dời giờ quá ${minutes} phút là đổi lịch: thành viên sẽ được báo lịch mới.';

	late final Translations$createFlight$scheduleChange$vi scheduleChange = Translations$createFlight$scheduleChange$vi.internal(_root);

	/// vi: 'Flight vừa được người khác sửa. Đã tải lại, kiểm tra rồi lưu lại.'
	String get staleReloaded => 'Flight vừa được người khác sửa. Đã tải lại, kiểm tra rồi lưu lại.';

	late final Translations$createFlight$error$vi error = Translations$createFlight$error$vi.internal(_root);
}

// Path: purpose
class Translations$purpose$vi {
	Translations$purpose$vi.internal(this._root);

	final Translations _root; // ignore: unused_field

	// Translations

	/// vi: 'Giao lưu'
	String get social => 'Giao lưu';

	/// vi: 'Luyện tập'
	String get practice => 'Luyện tập';

	/// vi: 'Thi đấu'
	String get competitive => 'Thi đấu';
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

	/// vi: '{{count}} mục mới'
	String badge({required Object count}) => '${count} mục mới';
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

	/// vi: 'Quyền riêng tư'
	String get privacy => 'Quyền riêng tư';

	/// vi: 'Chia sẻ số điện thoại'
	String get sharePhone => 'Chia sẻ số điện thoại';

	/// vi: 'Thành viên cùng Flight thấy số của bạn để liên lạc. Người ngoài Flight không thấy.'
	String get sharePhoneHint => 'Thành viên cùng Flight thấy số của bạn để liên lạc. Người ngoài Flight không thấy.';

	/// vi: 'Người đã chặn'
	String get blocked => 'Người đã chặn';
}

// Path: placeholder
class Translations$placeholder$vi {
	Translations$placeholder$vi.internal(this._root);

	final Translations _root; // ignore: unused_field

	// Translations
	late final Translations$placeholder$trips$vi trips = Translations$placeholder$trips$vi.internal(_root);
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

// Path: notifications
class Translations$notifications$vi {
	Translations$notifications$vi.internal(this._root);

	final Translations _root; // ignore: unused_field

	// Translations

	/// vi: 'Thông báo'
	String get title => 'Thông báo';

	/// vi: 'Đọc tất cả'
	String get readAll => 'Đọc tất cả';

	/// vi: 'Chưa đọc'
	String get unread => 'Chưa đọc';

	/// vi: 'Chưa có thông báo'
	String get emptyTitle => 'Chưa có thông báo';

	/// vi: 'Khi Host duyệt bạn, sân xác nhận hay Flight đổi lịch, thông báo sẽ hiện ở đây.'
	String get empty => 'Khi Host duyệt bạn, sân xác nhận hay Flight đổi lịch, thông báo sẽ hiện ở đây.';

	/// vi: 'Chưa tải thêm được thông báo.'
	String get loadMoreError => 'Chưa tải thêm được thông báo.';

	/// vi: 'Lý do: {{reason}}'
	String reason({required Object reason}) => 'Lý do: ${reason}';

	/// vi: 'Giờ sân đề xuất: {{time}}'
	String proposed({required Object time}) => 'Giờ sân đề xuất: ${time}';

	/// vi: 'Có cập nhật mới về Flight của bạn'
	String get typeUnknown => 'Có cập nhật mới về Flight của bạn';

	late final Translations$notifications$type$vi type = Translations$notifications$type$vi.internal(_root);
}

// Path: trips
class Translations$trips$vi {
	Translations$trips$vi.internal(this._root);

	final Translations _root; // ignore: unused_field

	// Translations

	/// vi: 'Chuyến của tôi'
	String get title => 'Chuyến của tôi';

	/// vi: 'Nhóm chuyến'
	String get tabsLabel => 'Nhóm chuyến';

	late final Translations$trips$tab$vi tab = Translations$trips$tab$vi.internal(_root);

	/// vi: 'Cần bạn xử lý'
	String get needsYou => 'Cần bạn xử lý';

	/// vi: 'Chuyến khác'
	String get others => 'Chuyến khác';

	late final Translations$trips$role$vi role = Translations$trips$role$vi.internal(_root);
	late final Translations$trips$action$vi action = Translations$trips$action$vi.internal(_root);

	/// vi: '{{accepted}}/{{capacity}} người'
	String people({required Object accepted, required Object capacity}) => '${accepted}/${capacity} người';

	/// vi: 'Chưa ghi nhận buổi chơi'
	String get notRecorded => 'Chưa ghi nhận buổi chơi';

	/// vi: 'Bạn: Đã chơi'
	String get youAttended => 'Bạn: Đã chơi';

	/// vi: 'Bạn: Vắng mặt'
	String get youNoShow => 'Bạn: Vắng mặt';

	/// vi: '{{name}} ghi nhận lúc {{time}}'
	String recordedBy({required Object name, required Object time}) => '${name} ghi nhận lúc ${time}';

	/// vi: 'Flight đã hủy'
	String get flightCancelled => 'Flight đã hủy';

	/// vi: 'Lý do: {{reason}}'
	String reason({required Object reason}) => 'Lý do: ${reason}';

	/// vi: 'Bạn đã rút khỏi Flight'
	String get withdrawn => 'Bạn đã rút khỏi Flight';

	/// vi: 'Không được duyệt'
	String get declined => 'Không được duyệt';

	/// vi: 'Hết hạn: Host chưa duyệt trước giờ chơi'
	String get expired => 'Hết hạn: Host chưa duyệt trước giờ chơi';

	late final Translations$trips$empty$vi empty = Translations$trips$empty$vi.internal(_root);

	/// vi: 'Không tải thêm được chuyến.'
	String get loadMoreError => 'Không tải thêm được chuyến.';
}

// Path: attendance
class Translations$attendance$vi {
	Translations$attendance$vi.internal(this._root);

	final Translations _root; // ignore: unused_field

	// Translations

	/// vi: 'Ghi nhận buổi chơi'
	String get title => 'Ghi nhận buổi chơi';

	/// vi: 'Chọn Đã chơi hoặc Vắng mặt cho từng người, kể cả bạn.'
	String get hint => 'Chọn Đã chơi hoặc Vắng mặt cho từng người, kể cả bạn.';

	/// vi: 'Bạn có thể sửa ghi nhận trong 7 ngày kể từ lần ghi đầu.'
	String get editHint => 'Bạn có thể sửa ghi nhận trong 7 ngày kể từ lần ghi đầu.';

	/// vi: 'Đã chơi'
	String get attended => 'Đã chơi';

	/// vi: 'Vắng mặt'
	String get noShow => 'Vắng mặt';

	/// vi: '{{name}}: đã chơi hay vắng mặt'
	String choiceFor({required Object name}) => '${name}: đã chơi hay vắng mặt';

	/// vi: 'Lưu ghi nhận'
	String get save => 'Lưu ghi nhận';

	/// vi: 'Đang lưu…'
	String get saving => 'Đang lưu…';

	/// vi: 'Đã lưu ghi nhận buổi chơi.'
	String get saved => 'Đã lưu ghi nhận buổi chơi.';

	/// vi: 'Danh sách thành viên vừa thay đổi. Hãy chọn lại.'
	String get membersChanged => 'Danh sách thành viên vừa thay đổi. Hãy chọn lại.';

	/// vi: 'Chưa tới giờ chơi hoặc đã quá 7 ngày để sửa ghi nhận.'
	String get notAllowed => 'Chưa tới giờ chơi hoặc đã quá 7 ngày để sửa ghi nhận.';
}

// Path: moderation
class Translations$moderation$vi {
	Translations$moderation$vi.internal(this._root);

	final Translations _root; // ignore: unused_field

	// Translations

	/// vi: 'Tùy chọn cho {{name}}'
	String memberActions({required Object name}) => 'Tùy chọn cho ${name}';

	/// vi: 'Báo cáo người này'
	String get reportUser => 'Báo cáo người này';

	/// vi: 'Chặn người này'
	String get blockUser => 'Chặn người này';

	/// vi: 'Báo cáo {{name}}'
	String reportUserTitle({required Object name}) => 'Báo cáo ${name}';

	/// vi: 'Báo cáo Flight'
	String get reportFlight => 'Báo cáo Flight';

	/// vi: 'Chọn lý do hoặc mô tả ngắn. Đội ngũ FlyGolf sẽ xem xét; người bị báo cáo không biết ai đã báo cáo.'
	String get reportBody => 'Chọn lý do hoặc mô tả ngắn. Đội ngũ FlyGolf sẽ xem xét; người bị báo cáo không biết ai đã báo cáo.';

	late final Translations$moderation$reasons$vi reasons = Translations$moderation$reasons$vi.internal(_root);

	/// vi: 'Mô tả thêm (không bắt buộc)'
	String get detailLabel => 'Mô tả thêm (không bắt buộc)';

	/// vi: 'Chuyện gì đã xảy ra?'
	String get detailHint => 'Chuyện gì đã xảy ra?';

	/// vi: 'Chọn một lý do hoặc nhập mô tả.'
	String get reasonRequired => 'Chọn một lý do hoặc nhập mô tả.';

	/// vi: 'Gửi báo cáo'
	String get send => 'Gửi báo cáo';

	/// vi: 'Đã gửi báo cáo. Cảm ơn bạn.'
	String get reported => 'Đã gửi báo cáo. Cảm ơn bạn.';

	/// vi: 'Chặn {{name}}?'
	String blockTitle({required Object name}) => 'Chặn ${name}?';

	/// vi: 'Hai bạn sẽ không thấy Flight của nhau và không xin vào Flight của nhau được. Bạn có thể bỏ chặn trong Hồ sơ.'
	String get blockBody => 'Hai bạn sẽ không thấy Flight của nhau và không xin vào Flight của nhau được. Bạn có thể bỏ chặn trong Hồ sơ.';

	/// vi: 'Chặn'
	String get blockConfirm => 'Chặn';

	/// vi: 'Đã chặn {{name}}.'
	String blocked({required Object name}) => 'Đã chặn ${name}.';

	/// vi: 'Người đã chặn'
	String get blockedTitle => 'Người đã chặn';

	/// vi: 'Những người này không thấy Flight của bạn và bạn không thấy Flight của họ.'
	String get blockedLead => 'Những người này không thấy Flight của bạn và bạn không thấy Flight của họ.';

	/// vi: 'Bạn chưa chặn ai'
	String get blockedEmptyTitle => 'Bạn chưa chặn ai';

	/// vi: 'Khi chặn một người từ Chi tiết Flight, người đó sẽ hiện ở đây.'
	String get blockedEmpty => 'Khi chặn một người từ Chi tiết Flight, người đó sẽ hiện ở đây.';

	/// vi: 'Chặn lúc {{time}}'
	String blockedAt({required Object time}) => 'Chặn lúc ${time}';

	/// vi: 'Bỏ chặn'
	String get unblock => 'Bỏ chặn';

	/// vi: 'Bỏ chặn {{name}}?'
	String unblockTitle({required Object name}) => 'Bỏ chặn ${name}?';

	/// vi: 'Hai bạn sẽ lại thấy Flight của nhau.'
	String get unblockBody => 'Hai bạn sẽ lại thấy Flight của nhau.';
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

// Path: flights.filter
class Translations$flights$filter$vi {
	Translations$flights$filter$vi.internal(this._root);

	final Translations _root; // ignore: unused_field

	// Translations

	/// vi: 'Ngày'
	String get date => 'Ngày';

	/// vi: 'Sân'
	String get course => 'Sân';

	/// vi: 'Còn chỗ'
	String get openOnly => 'Còn chỗ';

	/// vi: 'Mọi ngày'
	String get anyDate => 'Mọi ngày';

	/// vi: 'Hôm nay'
	String get today => 'Hôm nay';

	/// vi: 'Ngày mai'
	String get tomorrow => 'Ngày mai';

	/// vi: 'Chọn ngày…'
	String get pickDate => 'Chọn ngày…';

	/// vi: 'Mọi sân'
	String get anyCourse => 'Mọi sân';

	/// vi: 'Tìm sân theo tên'
	String get searchCourse => 'Tìm sân theo tên';

	/// vi: 'Đặt lại'
	String get reset => 'Đặt lại';

	/// vi: 'Lọc Flight'
	String get title => 'Lọc Flight';

	/// vi: 'Chọn ngày chơi'
	String get dateTitle => 'Chọn ngày chơi';

	/// vi: 'Chọn sân'
	String get courseTitle => 'Chọn sân';

	/// vi: 'Không tìm thấy sân'
	String get noCourse => 'Không tìm thấy sân';
}

// Path: flights.card
class Translations$flights$card$vi {
	Translations$flights$card$vi.internal(this._root);

	final Translations _root; // ignore: unused_field

	// Translations

	/// vi: 'Còn {{open}} chỗ · {{accepted}}/{{capacity}}'
	String slots({required Object open, required Object accepted, required Object capacity}) => 'Còn ${open} chỗ · ${accepted}/${capacity}';

	/// vi: 'Hết chỗ · {{accepted}}/{{capacity}}'
	String full({required Object accepted, required Object capacity}) => 'Hết chỗ · ${accepted}/${capacity}';

	/// vi: 'Host {{name}}'
	String host({required Object name}) => 'Host ${name}';

	/// vi: 'Hạn tuyển {{time}}'
	String deadline({required Object time}) => 'Hạn tuyển ${time}';

	/// vi: 'Tối thiểu {{min}}'
	String minPlayers({required Object min}) => 'Tối thiểu ${min}';

	/// vi: 'Chưa đủ tối thiểu'
	String get belowMinimum => 'Chưa đủ tối thiểu';

	/// vi: 'Bạn là Host'
	String get youHost => 'Bạn là Host';

	/// vi: 'Bạn đã tham gia'
	String get youMember => 'Bạn đã tham gia';

	/// vi: 'Bạn đã xin vào'
	String get youRequested => 'Bạn đã xin vào';
}

// Path: flights.atCourse
class Translations$flights$atCourse$vi {
	Translations$flights$atCourse$vi.internal(this._root);

	final Translations _root; // ignore: unused_field

	// Translations

	/// vi: 'Flight đang tuyển ở sân'
	String get title => 'Flight đang tuyển ở sân';

	/// vi: 'Xem tất cả ({{count}})'
	String seeAll({required Object count}) => 'Xem tất cả (${count})';

	/// vi: 'Chưa có Flight nào đang tuyển ở sân này.'
	String get empty => 'Chưa có Flight nào đang tuyển ở sân này.';

	/// vi: 'Chưa tải được Flight ở sân.'
	String get error => 'Chưa tải được Flight ở sân.';
}

// Path: flight.info
class Translations$flight$info$vi {
	Translations$flight$info$vi.internal(this._root);

	final Translations _root; // ignore: unused_field

	// Translations

	/// vi: 'Đối tượng'
	String get audience => 'Đối tượng';

	/// vi: 'Số người'
	String get players => 'Số người';

	/// vi: '{{accepted}}/{{capacity}} · tối thiểu {{min}}'
	String playersValue({required Object accepted, required Object capacity, required Object min}) => '${accepted}/${capacity} · tối thiểu ${min}';

	/// vi: 'Host đi cùng {{count}} người'
	String companions({required Object count}) => 'Host đi cùng ${count} người';

	/// vi: 'Hạn tuyển'
	String get deadline => 'Hạn tuyển';

	/// vi: 'Mục đích'
	String get purpose => 'Mục đích';

	/// vi: 'Mô tả'
	String get description => 'Mô tả';

	/// vi: 'Flight chưa đủ số người tối thiểu. Nếu đến hạn tuyển vẫn thiếu, Host có thể hủy Flight.'
	String get belowMinimum => 'Flight chưa đủ số người tối thiểu. Nếu đến hạn tuyển vẫn thiếu, Host có thể hủy Flight.';

	/// vi: 'Mở chi tiết sân {{name}}'
	String openCourse({required Object name}) => 'Mở chi tiết sân ${name}';
}

// Path: flight.banner
class Translations$flight$banner$vi {
	Translations$flight$banner$vi.internal(this._root);

	final Translations _root; // ignore: unused_field

	// Translations

	/// vi: 'Bạn đã gửi yêu cầu. Đang chờ Host duyệt.'
	String get requested => 'Bạn đã gửi yêu cầu. Đang chờ Host duyệt.';

	/// vi: 'Bạn đã ở trong Flight này.'
	String get member => 'Bạn đã ở trong Flight này.';

	/// vi: 'Flight đã đủ chỗ.'
	String get full => 'Flight đã đủ chỗ.';

	/// vi: 'Host đã ngừng nhận người.'
	String get closed => 'Host đã ngừng nhận người.';

	/// vi: 'Flight đã hủy lúc {{time}}.'
	String cancelled({required Object time}) => 'Flight đã hủy lúc ${time}.';

	/// vi: 'Lý do: {{reason}}'
	String cancelReason({required Object reason}) => 'Lý do: ${reason}';

	/// vi: 'Flight đã chơi xong.'
	String get completed => 'Flight đã chơi xong.';

	/// vi: 'Host {{name}} ghi nhận lúc {{time}}.'
	String attendanceRecorded({required Object name, required Object time}) => 'Host ${name} ghi nhận lúc ${time}.';

	/// vi: 'Đã qua giờ chơi. Host cần ghi nhận ai đã chơi.'
	String get attendanceDue => 'Đã qua giờ chơi. Host cần ghi nhận ai đã chơi.';
}

// Path: flight.requests
class Translations$flight$requests$vi {
	Translations$flight$requests$vi.internal(this._root);

	final Translations _root; // ignore: unused_field

	// Translations

	/// vi: 'Yêu cầu tham gia ({{count}})'
	String title({required Object count}) => 'Yêu cầu tham gia (${count})';

	/// vi: 'Chưa khai handicap'
	String get noHandicap => 'Chưa khai handicap';

	/// vi: 'Handicap {{value}}'
	String handicap({required Object value}) => 'Handicap ${value}';

	/// vi: 'Gửi lúc {{time}}'
	String sentAt({required Object time}) => 'Gửi lúc ${time}';

	/// vi: 'Duyệt'
	String get accept => 'Duyệt';

	/// vi: 'Từ chối'
	String get decline => 'Từ chối';

	/// vi: 'Đã duyệt {{name}}.'
	String accepted({required Object name}) => 'Đã duyệt ${name}.';

	/// vi: 'Đã từ chối {{name}}.'
	String declined({required Object name}) => 'Đã từ chối ${name}.';
}

// Path: flight.members
class Translations$flight$members$vi {
	Translations$flight$members$vi.internal(this._root);

	final Translations _root; // ignore: unused_field

	// Translations

	/// vi: 'Thành viên ({{accepted}}/{{capacity}})'
	String title({required Object accepted, required Object capacity}) => 'Thành viên (${accepted}/${capacity})';

	/// vi: 'Host'
	String get host => 'Host';

	/// vi: 'Bạn'
	String get you => 'Bạn';

	/// vi: 'Gọi {{phone}}'
	String call({required Object phone}) => 'Gọi ${phone}';

	/// vi: 'Không mở được trình gọi điện.'
	String get callError => 'Không mở được trình gọi điện.';

	late final Translations$flight$members$hidden$vi hidden = Translations$flight$members$hidden$vi.internal(_root);

	/// vi: 'Đã chơi'
	String get attended => 'Đã chơi';

	/// vi: 'Vắng mặt'
	String get noShow => 'Vắng mặt';
}

// Path: flight.action
class Translations$flight$action$vi {
	Translations$flight$action$vi.internal(this._root);

	final Translations _root; // ignore: unused_field

	// Translations

	/// vi: 'Xin vào Flight'
	String get requestJoin => 'Xin vào Flight';

	/// vi: 'Hủy yêu cầu'
	String get cancelRequest => 'Hủy yêu cầu';

	/// vi: 'Rút khỏi Flight'
	String get withdraw => 'Rút khỏi Flight';

	/// vi: 'Tùy chọn của Host'
	String get menu => 'Tùy chọn của Host';

	/// vi: 'Sửa Flight'
	String get edit => 'Sửa Flight';

	/// vi: 'Đóng tuyển'
	String get close => 'Đóng tuyển';

	/// vi: 'Mở tuyển lại'
	String get reopen => 'Mở tuyển lại';

	/// vi: 'Hủy Flight'
	String get cancel => 'Hủy Flight';

	/// vi: 'Không'
	String get keep => 'Không';

	/// vi: 'Ghi nhận buổi chơi'
	String get recordAttendance => 'Ghi nhận buổi chơi';

	/// vi: 'Sửa ghi nhận buổi chơi'
	String get editAttendance => 'Sửa ghi nhận buổi chơi';
}

// Path: flight.join
class Translations$flight$join$vi {
	Translations$flight$join$vi.internal(this._root);

	final Translations _root; // ignore: unused_field

	// Translations

	/// vi: 'Xin vào Flight'
	String get title => 'Xin vào Flight';

	/// vi: 'Lời nhắn cho Host (không bắt buộc)'
	String get messageLabel => 'Lời nhắn cho Host (không bắt buộc)';

	/// vi: 'Ví dụ: mình chơi khoảng 18 gậy'
	String get messageHint => 'Ví dụ: mình chơi khoảng 18 gậy';

	/// vi: 'Gửi yêu cầu'
	String get send => 'Gửi yêu cầu';

	/// vi: 'Đã gửi yêu cầu. Chờ Host duyệt.'
	String get sent => 'Đã gửi yêu cầu. Chờ Host duyệt.';
}

// Path: flight.cancelRequest
class Translations$flight$cancelRequest$vi {
	Translations$flight$cancelRequest$vi.internal(this._root);

	final Translations _root; // ignore: unused_field

	// Translations

	/// vi: 'Đã hủy yêu cầu.'
	String get done => 'Đã hủy yêu cầu.';
}

// Path: flight.withdraw
class Translations$flight$withdraw$vi {
	Translations$flight$withdraw$vi.internal(this._root);

	final Translations _root; // ignore: unused_field

	// Translations

	/// vi: 'Rút khỏi Flight?'
	String get title => 'Rút khỏi Flight?';

	/// vi: 'Chỗ của bạn sẽ mở lại cho người khác. Host sẽ được báo.'
	String get body => 'Chỗ của bạn sẽ mở lại cho người khác. Host sẽ được báo.';

	/// vi: 'Chính sách hủy của sân: {{policy}}'
	String policy({required Object policy}) => 'Chính sách hủy của sân: ${policy}';

	/// vi: 'Rút khỏi Flight'
	String get confirm => 'Rút khỏi Flight';

	/// vi: 'Bạn đã rút khỏi Flight.'
	String get done => 'Bạn đã rút khỏi Flight.';

	/// vi: 'Lý do (không bắt buộc)'
	String get reasonLabel => 'Lý do (không bắt buộc)';

	/// vi: 'Ví dụ: bận việc đột xuất'
	String get reasonHint => 'Ví dụ: bận việc đột xuất';
}

// Path: flight.close
class Translations$flight$close$vi {
	Translations$flight$close$vi.internal(this._root);

	final Translations _root; // ignore: unused_field

	// Translations

	/// vi: 'Đóng tuyển?'
	String get title => 'Đóng tuyển?';

	/// vi: 'Flight sẽ không nhận thêm người và các yêu cầu đang chờ sẽ bị từ chối. Không mở lại được.'
	String get body => 'Flight sẽ không nhận thêm người và các yêu cầu đang chờ sẽ bị từ chối. Không mở lại được.';

	/// vi: 'Đóng tuyển'
	String get confirm => 'Đóng tuyển';

	/// vi: 'Đã đóng tuyển.'
	String get done => 'Đã đóng tuyển.';
}

// Path: flight.reopen
class Translations$flight$reopen$vi {
	Translations$flight$reopen$vi.internal(this._root);

	final Translations _root; // ignore: unused_field

	// Translations

	/// vi: 'Mở tuyển lại?'
	String get title => 'Mở tuyển lại?';

	/// vi: 'Xác nhận của sân sẽ bị hủy và Flight quay về Đang tuyển. Bạn sẽ cần gửi lại yêu cầu cho sân.'
	String get body => 'Xác nhận của sân sẽ bị hủy và Flight quay về Đang tuyển. Bạn sẽ cần gửi lại yêu cầu cho sân.';

	/// vi: 'Mở tuyển lại'
	String get confirm => 'Mở tuyển lại';

	/// vi: 'Đã mở tuyển lại.'
	String get done => 'Đã mở tuyển lại.';
}

// Path: flight.cancel
class Translations$flight$cancel$vi {
	Translations$flight$cancel$vi.internal(this._root);

	final Translations _root; // ignore: unused_field

	// Translations

	/// vi: 'Hủy Flight?'
	String get title => 'Hủy Flight?';

	/// vi: 'Mọi thành viên sẽ được báo. Không hoàn tác được.'
	String get body => 'Mọi thành viên sẽ được báo. Không hoàn tác được.';

	/// vi: 'Lý do hủy'
	String get reasonLabel => 'Lý do hủy';

	/// vi: 'Ví dụ: trời mưa lớn'
	String get reasonHint => 'Ví dụ: trời mưa lớn';

	/// vi: 'Hủy Flight'
	String get confirm => 'Hủy Flight';

	/// vi: 'Đã hủy Flight.'
	String get done => 'Đã hủy Flight.';

	/// vi: 'Nhập lý do hủy.'
	String get reasonRequired => 'Nhập lý do hủy.';
}

// Path: flight.courseRequest
class Translations$flight$courseRequest$vi {
	Translations$flight$courseRequest$vi.internal(this._root);

	final Translations _root; // ignore: unused_field

	// Translations

	/// vi: 'Yêu cầu sân'
	String get title => 'Yêu cầu sân';

	/// vi: 'Chưa gửi yêu cầu sân'
	String get none => 'Chưa gửi yêu cầu sân';

	/// vi: 'Có thể gửi trước khi đủ người. Sân xác nhận theo khung giờ tiếp nhận.'
	String get noneHint => 'Có thể gửi trước khi đủ người. Sân xác nhận theo khung giờ tiếp nhận.';

	/// vi: 'Gửi yêu cầu sân'
	String get send => 'Gửi yêu cầu sân';

	/// vi: 'Gửi lại yêu cầu'
	String get resend => 'Gửi lại yêu cầu';

	/// vi: 'Giờ mong muốn: {{time}}'
	String wantedTime({required Object time}) => 'Giờ mong muốn: ${time}';

	/// vi: 'Sân sẽ xác nhận, từ chối hoặc đề xuất giờ khác.'
	String get pendingHint => 'Sân sẽ xác nhận, từ chối hoặc đề xuất giờ khác.';

	/// vi: 'Sân đã xác nhận lúc {{time}}'
	String confirmedAt({required Object time}) => 'Sân đã xác nhận lúc ${time}';

	/// vi: 'Sân đã xác nhận'
	String get confirmed => 'Sân đã xác nhận';

	/// vi: 'FlyGolf xác nhận thay sân'
	String get viaAdmin => 'FlyGolf xác nhận thay sân';

	/// vi: 'Sân từ chối yêu cầu.'
	String get rejected => 'Sân từ chối yêu cầu.';

	/// vi: 'Bạn có thể gửi lại hoặc liên hệ sân.'
	String get rejectedHint => 'Bạn có thể gửi lại hoặc liên hệ sân.';

	/// vi: 'Sân đề xuất {{proposed}} thay cho {{requested}}'
	String proposed({required Object proposed, required Object requested}) => 'Sân đề xuất ${proposed} thay cho ${requested}';

	/// vi: '“{{note}}”'
	String partnerNote({required Object note}) => '“${note}”';

	/// vi: 'Phản hồi lúc {{time}}'
	String respondedAt({required Object time}) => 'Phản hồi lúc ${time}';

	/// vi: 'Đang chờ Host trả lời giờ mới.'
	String get waitingHost => 'Đang chờ Host trả lời giờ mới.';

	/// vi: 'Nhận giờ mới'
	String get acceptProposal => 'Nhận giờ mới';

	/// vi: 'Không nhận'
	String get declineProposal => 'Không nhận';

	/// vi: 'Đã hủy yêu cầu'
	String get cancelled => 'Đã hủy yêu cầu';

	/// vi: 'Yêu cầu sân vừa thay đổi. Đã tải lại thông tin mới nhất.'
	String get invalidState => 'Yêu cầu sân vừa thay đổi. Đã tải lại thông tin mới nhất.';

	late final Translations$flight$courseRequest$accept$vi accept = Translations$flight$courseRequest$accept$vi.internal(_root);
	late final Translations$flight$courseRequest$decline$vi decline = Translations$flight$courseRequest$decline$vi.internal(_root);
	late final Translations$flight$courseRequest$sheet$vi sheet = Translations$flight$courseRequest$sheet$vi.internal(_root);
}

// Path: createFlight.scheduleChange
class Translations$createFlight$scheduleChange$vi {
	Translations$createFlight$scheduleChange$vi.internal(this._root);

	final Translations _root; // ignore: unused_field

	// Translations

	/// vi: 'Đổi lịch Flight?'
	String get title => 'Đổi lịch Flight?';

	/// vi: 'Bạn đổi {{what}}. Thành viên đã vào Flight sẽ nhận thông báo lịch mới.'
	String body({required Object what}) => 'Bạn đổi ${what}. Thành viên đã vào Flight sẽ nhận thông báo lịch mới.';

	/// vi: 'Yêu cầu sân hiện tại sẽ bị hủy. Sau khi lưu, hãy gửi lại yêu cầu cho lịch mới.'
	String get courseRequest => 'Yêu cầu sân hiện tại sẽ bị hủy. Sau khi lưu, hãy gửi lại yêu cầu cho lịch mới.';

	/// vi: 'sân'
	String get course => 'sân';

	/// vi: 'ngày'
	String get day => 'ngày';

	/// vi: 'giờ'
	String get time => 'giờ';

	/// vi: 'Đổi lịch và lưu'
	String get confirm => 'Đổi lịch và lưu';

	/// vi: 'Xem lại'
	String get review => 'Xem lại';
}

// Path: createFlight.error
class Translations$createFlight$error$vi {
	Translations$createFlight$error$vi.internal(this._root);

	final Translations _root; // ignore: unused_field

	// Translations

	/// vi: 'Giờ chơi phải sau hiện tại ít nhất {{hours}} giờ.'
	String tooSoon({required Object hours}) => 'Giờ chơi phải sau hiện tại ít nhất ${hours} giờ.';

	/// vi: 'Hạn tuyển phải trước giờ chơi.'
	String get deadlineAfterTee => 'Hạn tuyển phải trước giờ chơi.';

	/// vi: 'Hạn tuyển phải sau hiện tại.'
	String get deadlinePast => 'Hạn tuyển phải sau hiện tại.';

	/// vi: 'Tối thiểu không được lớn hơn số chỗ.'
	String get minAboveCapacity => 'Tối thiểu không được lớn hơn số chỗ.';

	/// vi: 'Số chỗ không được ít hơn {{count}} người đang có.'
	String capacityBelowMembers({required Object count}) => 'Số chỗ không được ít hơn ${count} người đang có.';

	/// vi: 'Chọn sân.'
	String get pickCourse => 'Chọn sân.';

	/// vi: 'Chọn mục đích.'
	String get pickPurpose => 'Chọn mục đích.';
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
	late final Translations$errors$field$teeTime$vi teeTime = Translations$errors$field$teeTime$vi.internal(_root);
	late final Translations$errors$field$recruitDeadline$vi recruitDeadline = Translations$errors$field$recruitDeadline$vi.internal(_root);
	late final Translations$errors$field$capacity$vi capacity = Translations$errors$field$capacity$vi.internal(_root);
	late final Translations$errors$field$minPlayers$vi minPlayers = Translations$errors$field$minPlayers$vi.internal(_root);
	late final Translations$errors$field$companionsCount$vi companionsCount = Translations$errors$field$companionsCount$vi.internal(_root);
	late final Translations$errors$field$purpose$vi purpose = Translations$errors$field$purpose$vi.internal(_root);
	late final Translations$errors$field$description$vi description = Translations$errors$field$description$vi.internal(_root);
	late final Translations$errors$field$message$vi message = Translations$errors$field$message$vi.internal(_root);
	late final Translations$errors$field$reason$vi reason = Translations$errors$field$reason$vi.internal(_root);
}

// Path: notifications.type
class Translations$notifications$type$vi {
	Translations$notifications$type$vi.internal(this._root);

	final Translations _root; // ignore: unused_field

	// Translations

	/// vi: 'Có người xin vào Flight của bạn'
	String get member_requested => 'Có người xin vào Flight của bạn';

	/// vi: 'Host đã duyệt bạn vào Flight'
	String get member_accepted => 'Host đã duyệt bạn vào Flight';

	/// vi: 'Host chưa duyệt yêu cầu xin vào của bạn'
	String get member_declined => 'Host chưa duyệt yêu cầu xin vào của bạn';

	/// vi: 'Yêu cầu xin vào đã hết hạn do Flight hết hạn tuyển'
	String get member_declined_expired => 'Yêu cầu xin vào đã hết hạn do Flight hết hạn tuyển';

	/// vi: 'Một thành viên đã rút khỏi Flight của bạn'
	String get member_withdrawn => 'Một thành viên đã rút khỏi Flight của bạn';

	/// vi: 'Flight đã bị huỷ'
	String get flight_cancelled => 'Flight đã bị huỷ';

	/// vi: 'Host đã đổi lịch Flight'
	String get flight_schedule_changed => 'Host đã đổi lịch Flight';

	/// vi: 'Flight của bạn diễn ra trong 24 giờ tới'
	String get flight_reminder_24h => 'Flight của bạn diễn ra trong 24 giờ tới';

	/// vi: 'Flight của bạn đã hết hạn tuyển'
	String get recruitment_expired => 'Flight của bạn đã hết hạn tuyển';

	/// vi: 'Có yêu cầu sân mới'
	String get course_request_new => 'Có yêu cầu sân mới';

	/// vi: 'Sân đã xác nhận Flight'
	String get course_request_confirmed => 'Sân đã xác nhận Flight';

	/// vi: 'Sân đã từ chối yêu cầu sân'
	String get course_request_rejected => 'Sân đã từ chối yêu cầu sân';

	/// vi: 'Sân đề xuất giờ khác'
	String get course_request_proposed_time => 'Sân đề xuất giờ khác';

	/// vi: 'Host đã nhận giờ sân đề xuất'
	String get course_request_proposal_accepted => 'Host đã nhận giờ sân đề xuất';

	/// vi: 'Sân đã thu hồi xác nhận'
	String get course_request_revoked => 'Sân đã thu hồi xác nhận';

	/// vi: 'Host đã huỷ yêu cầu sân'
	String get course_request_cancelled_by_host => 'Host đã huỷ yêu cầu sân';
}

// Path: trips.tab
class Translations$trips$tab$vi {
	Translations$trips$tab$vi.internal(this._root);

	final Translations _root; // ignore: unused_field

	// Translations

	/// vi: 'Sắp tới'
	String get upcoming => 'Sắp tới';

	/// vi: 'Đã chơi'
	String get played => 'Đã chơi';

	/// vi: 'Đã hủy'
	String get cancelled => 'Đã hủy';
}

// Path: trips.role
class Translations$trips$role$vi {
	Translations$trips$role$vi.internal(this._root);

	final Translations _root; // ignore: unused_field

	// Translations

	/// vi: 'Bạn là Host'
	String get host => 'Bạn là Host';

	/// vi: 'Bạn đã tham gia'
	String get member => 'Bạn đã tham gia';

	/// vi: 'Chờ Host duyệt'
	String get requested => 'Chờ Host duyệt';
}

// Path: trips.action
class Translations$trips$action$vi {
	Translations$trips$action$vi.internal(this._root);

	final Translations _root; // ignore: unused_field

	// Translations

	/// vi: 'Sân đề xuất giờ khác: đồng ý hoặc từ chối'
	String get course_change_proposed => 'Sân đề xuất giờ khác: đồng ý hoặc từ chối';

	/// vi: 'Host đã đổi lịch: xác nhận bạn còn tham gia'
	String get reconfirm_change => 'Host đã đổi lịch: xác nhận bạn còn tham gia';

	/// vi: 'Ghi nhận ai đã chơi'
	String get record_attendance => 'Ghi nhận ai đã chơi';
}

// Path: trips.empty
class Translations$trips$empty$vi {
	Translations$trips$empty$vi.internal(this._root);

	final Translations _root; // ignore: unused_field

	// Translations

	/// vi: 'Chưa có chuyến sắp tới'
	String get upcomingTitle => 'Chưa có chuyến sắp tới';

	/// vi: 'Tìm một Flight hợp lịch hoặc tạo Flight mới.'
	String get upcoming => 'Tìm một Flight hợp lịch hoặc tạo Flight mới.';

	/// vi: 'Tìm Flight'
	String get find => 'Tìm Flight';

	/// vi: 'Chưa có chuyến đã chơi'
	String get playedTitle => 'Chưa có chuyến đã chơi';

	/// vi: 'Chuyến đã qua giờ chơi sẽ hiện ở đây.'
	String get played => 'Chuyến đã qua giờ chơi sẽ hiện ở đây.';

	/// vi: 'Không có chuyến đã hủy'
	String get cancelledTitle => 'Không có chuyến đã hủy';

	/// vi: 'Flight bị hủy, bạn rút hoặc không được duyệt sẽ hiện ở đây.'
	String get cancelled => 'Flight bị hủy, bạn rút hoặc không được duyệt sẽ hiện ở đây.';
}

// Path: moderation.reasons
class Translations$moderation$reasons$vi {
	Translations$moderation$reasons$vi.internal(this._root);

	final Translations _root; // ignore: unused_field

	// Translations

	/// vi: 'Spam, quảng cáo'
	String get spam => 'Spam, quảng cáo';

	/// vi: 'Lời lẽ không phù hợp'
	String get abuse => 'Lời lẽ không phù hợp';

	/// vi: 'Hẹn rồi không đến'
	String get noShow => 'Hẹn rồi không đến';

	/// vi: 'Thông tin giả'
	String get fake => 'Thông tin giả';

	/// vi: 'Lý do khác'
	String get other => 'Lý do khác';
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

// Path: flight.members.hidden
class Translations$flight$members$hidden$vi {
	Translations$flight$members$hidden$vi.internal(this._root);

	final Translations _root; // ignore: unused_field

	// Translations

	/// vi: 'Số điện thoại chỉ hiện với thành viên Flight.'
	String get not_member => 'Số điện thoại chỉ hiện với thành viên Flight.';

	/// vi: 'Người này chưa đồng ý chia sẻ số điện thoại.'
	String get not_consented => 'Người này chưa đồng ý chia sẻ số điện thoại.';
}

// Path: flight.courseRequest.accept
class Translations$flight$courseRequest$accept$vi {
	Translations$flight$courseRequest$accept$vi.internal(this._root);

	final Translations _root; // ignore: unused_field

	// Translations

	/// vi: 'Nhận giờ mới?'
	String get title => 'Nhận giờ mới?';

	/// vi: 'Giờ Flight sẽ đổi sang {{time}}. Thành viên trong Flight sẽ được báo.'
	String body({required Object time}) => 'Giờ Flight sẽ đổi sang ${time}. Thành viên trong Flight sẽ được báo.';

	/// vi: 'Nhận giờ mới'
	String get confirm => 'Nhận giờ mới';

	/// vi: 'Đã nhận giờ mới. Thành viên sẽ được báo.'
	String get done => 'Đã nhận giờ mới. Thành viên sẽ được báo.';
}

// Path: flight.courseRequest.decline
class Translations$flight$courseRequest$decline$vi {
	Translations$flight$courseRequest$decline$vi.internal(this._root);

	final Translations _root; // ignore: unused_field

	// Translations

	/// vi: 'Không nhận giờ mới?'
	String get title => 'Không nhận giờ mới?';

	/// vi: 'Yêu cầu bị hủy, bạn có thể gửi yêu cầu mới.'
	String get body => 'Yêu cầu bị hủy, bạn có thể gửi yêu cầu mới.';

	/// vi: 'Không nhận giờ mới'
	String get confirm => 'Không nhận giờ mới';

	/// vi: 'Đã không nhận giờ mới. Yêu cầu sân đã hủy.'
	String get done => 'Đã không nhận giờ mới. Yêu cầu sân đã hủy.';
}

// Path: flight.courseRequest.sheet
class Translations$flight$courseRequest$sheet$vi {
	Translations$flight$courseRequest$sheet$vi.internal(this._root);

	final Translations _root; // ignore: unused_field

	// Translations

	/// vi: 'Gửi yêu cầu cho {{course}}'
	String title({required Object course}) => 'Gửi yêu cầu cho ${course}';

	/// vi: 'Giờ mong muốn'
	String get wantedTime => 'Giờ mong muốn';

	/// vi: 'Số người dự kiến'
	String get players => 'Số người dự kiến';

	/// vi: '{{capacity}} (hiện có {{accepted}})'
	String playersValue({required Object capacity, required Object accepted}) => '${capacity} (hiện có ${accepted})';

	/// vi: 'Ghi chú cho sân (không bắt buộc)'
	String get noteLabel => 'Ghi chú cho sân (không bắt buộc)';

	/// vi: 'Ví dụ: cần thuê xe điện'
	String get noteHint => 'Ví dụ: cần thuê xe điện';

	/// vi: '{{count}}/{{max}} ký tự'
	String noteCount({required Object count, required Object max}) => '${count}/${max} ký tự';

	/// vi: 'Ghi chú tối đa {{max}} ký tự (đang có {{count}}).'
	String noteTooLong({required Object max, required Object count}) => 'Ghi chú tối đa ${max} ký tự (đang có ${count}).';

	/// vi: 'Đồng ý để sân thấy số điện thoại của tôi để liên hệ xác nhận'
	String get consent => 'Đồng ý để sân thấy số điện thoại của tôi để liên hệ xác nhận';

	/// vi: 'Cần đồng ý để sân liên hệ xác nhận yêu cầu.'
	String get consentRequired => 'Cần đồng ý để sân liên hệ xác nhận yêu cầu.';

	/// vi: 'Đây là yêu cầu, chưa phải đặt chỗ. Sân sẽ xác nhận, từ chối hoặc đề xuất giờ khác.'
	String get info => 'Đây là yêu cầu, chưa phải đặt chỗ. Sân sẽ xác nhận, từ chối hoặc đề xuất giờ khác.';

	/// vi: 'Gửi yêu cầu'
	String get submit => 'Gửi yêu cầu';

	/// vi: 'Đang gửi…'
	String get sending => 'Đang gửi…';

	/// vi: 'Đã gửi yêu cầu cho sân.'
	String get done => 'Đã gửi yêu cầu cho sân.';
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

// Path: errors.field.teeTime
class Translations$errors$field$teeTime$vi {
	Translations$errors$field$teeTime$vi.internal(this._root);

	final Translations _root; // ignore: unused_field

	// Translations

	/// vi: 'Giờ chơi không hợp lệ.'
	String get INVALID => 'Giờ chơi không hợp lệ.';

	/// vi: 'Giờ chơi quá gần hiện tại. Chọn giờ muộn hơn.'
	String get TOO_SOON => 'Giờ chơi quá gần hiện tại. Chọn giờ muộn hơn.';
}

// Path: errors.field.recruitDeadline
class Translations$errors$field$recruitDeadline$vi {
	Translations$errors$field$recruitDeadline$vi.internal(this._root);

	final Translations _root; // ignore: unused_field

	// Translations

	/// vi: 'Hạn tuyển phải trước giờ chơi.'
	String get INVALID => 'Hạn tuyển phải trước giờ chơi.';

	/// vi: 'Hạn tuyển phải sau hiện tại.'
	String get TOO_SOON => 'Hạn tuyển phải sau hiện tại.';
}

// Path: errors.field.capacity
class Translations$errors$field$capacity$vi {
	Translations$errors$field$capacity$vi.internal(this._root);

	final Translations _root; // ignore: unused_field

	// Translations

	/// vi: 'Số chỗ không được ít hơn số người đang có.'
	String get MIN => 'Số chỗ không được ít hơn số người đang có.';
}

// Path: errors.field.minPlayers
class Translations$errors$field$minPlayers$vi {
	Translations$errors$field$minPlayers$vi.internal(this._root);

	final Translations _root; // ignore: unused_field

	// Translations

	/// vi: 'Tối thiểu phải từ 2 và không lớn hơn số chỗ.'
	String get INVALID => 'Tối thiểu phải từ 2 và không lớn hơn số chỗ.';

	/// vi: 'Tối thiểu thấp hơn mức sân cho phép.'
	String get MIN => 'Tối thiểu thấp hơn mức sân cho phép.';

	/// vi: 'Tối thiểu lớn hơn số chỗ.'
	String get MAX => 'Tối thiểu lớn hơn số chỗ.';
}

// Path: errors.field.companionsCount
class Translations$errors$field$companionsCount$vi {
	Translations$errors$field$companionsCount$vi.internal(this._root);

	final Translations _root; // ignore: unused_field

	// Translations

	/// vi: 'Số người đi cùng phải nhỏ hơn số chỗ.'
	String get INVALID => 'Số người đi cùng phải nhỏ hơn số chỗ.';
}

// Path: errors.field.purpose
class Translations$errors$field$purpose$vi {
	Translations$errors$field$purpose$vi.internal(this._root);

	final Translations _root; // ignore: unused_field

	// Translations

	/// vi: 'Mục đích không hợp lệ. Chọn lại.'
	String get INVALID => 'Mục đích không hợp lệ. Chọn lại.';

	/// vi: 'Chọn mục đích.'
	String get REQUIRED => 'Chọn mục đích.';
}

// Path: errors.field.description
class Translations$errors$field$description$vi {
	Translations$errors$field$description$vi.internal(this._root);

	final Translations _root; // ignore: unused_field

	// Translations

	/// vi: 'Mô tả tối đa 500 ký tự.'
	String get MAX => 'Mô tả tối đa 500 ký tự.';
}

// Path: errors.field.message
class Translations$errors$field$message$vi {
	Translations$errors$field$message$vi.internal(this._root);

	final Translations _root; // ignore: unused_field

	// Translations

	/// vi: 'Lời nhắn tối đa 300 ký tự.'
	String get MAX => 'Lời nhắn tối đa 300 ký tự.';
}

// Path: errors.field.reason
class Translations$errors$field$reason$vi {
	Translations$errors$field$reason$vi.internal(this._root);

	final Translations _root; // ignore: unused_field

	// Translations

	/// vi: 'Nhập lý do hủy.'
	String get REQUIRED => 'Nhập lý do hủy.';

	/// vi: 'Lý do tối đa 300 ký tự.'
	String get MAX => 'Lý do tối đa 300 ký tự.';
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
			'flights.title' => 'Flight',
			'flights.create' => 'Tạo Flight',
			'flights.filter.date' => 'Ngày',
			'flights.filter.course' => 'Sân',
			'flights.filter.openOnly' => 'Còn chỗ',
			'flights.filter.anyDate' => 'Mọi ngày',
			'flights.filter.today' => 'Hôm nay',
			'flights.filter.tomorrow' => 'Ngày mai',
			'flights.filter.pickDate' => 'Chọn ngày…',
			'flights.filter.anyCourse' => 'Mọi sân',
			'flights.filter.searchCourse' => 'Tìm sân theo tên',
			'flights.filter.reset' => 'Đặt lại',
			'flights.filter.title' => 'Lọc Flight',
			'flights.filter.dateTitle' => 'Chọn ngày chơi',
			'flights.filter.courseTitle' => 'Chọn sân',
			'flights.filter.noCourse' => 'Không tìm thấy sân',
			'flights.card.slots' => ({required Object open, required Object accepted, required Object capacity}) => 'Còn ${open} chỗ · ${accepted}/${capacity}',
			'flights.card.full' => ({required Object accepted, required Object capacity}) => 'Hết chỗ · ${accepted}/${capacity}',
			'flights.card.host' => ({required Object name}) => 'Host ${name}',
			'flights.card.deadline' => ({required Object time}) => 'Hạn tuyển ${time}',
			'flights.card.minPlayers' => ({required Object min}) => 'Tối thiểu ${min}',
			'flights.card.belowMinimum' => 'Chưa đủ tối thiểu',
			'flights.card.youHost' => 'Bạn là Host',
			'flights.card.youMember' => 'Bạn đã tham gia',
			'flights.card.youRequested' => 'Bạn đã xin vào',
			'flights.emptyTitle' => 'Chưa có Flight phù hợp',
			'flights.emptyFiltered' => 'Thử bỏ bớt bộ lọc, hoặc tự tạo Flight.',
			'flights.emptyAll' => 'Chưa có Flight nào đang tuyển. Tạo Flight đầu tiên để rủ bạn chơi.',
			'flights.clearFilters' => 'Bỏ lọc',
			'flights.loadMoreError' => 'Chưa tải thêm được.',
			'flights.atCourse.title' => 'Flight đang tuyển ở sân',
			'flights.atCourse.seeAll' => ({required Object count}) => 'Xem tất cả (${count})',
			'flights.atCourse.empty' => 'Chưa có Flight nào đang tuyển ở sân này.',
			'flights.atCourse.error' => 'Chưa tải được Flight ở sân.',
			'flight.title' => 'Chi tiết Flight',
			'flight.notFoundTitle' => 'Không tìm thấy Flight',
			'flight.notFound' => 'Flight không còn hoặc bạn không xem được.',
			'flight.teeTimeEstimated' => 'Giờ dự kiến; sân chưa xác nhận',
			'flight.teeTimeConfirmed' => 'Giờ sân đã xác nhận',
			'flight.info.audience' => 'Đối tượng',
			'flight.info.players' => 'Số người',
			'flight.info.playersValue' => ({required Object accepted, required Object capacity, required Object min}) => '${accepted}/${capacity} · tối thiểu ${min}',
			'flight.info.companions' => ({required Object count}) => 'Host đi cùng ${count} người',
			'flight.info.deadline' => 'Hạn tuyển',
			'flight.info.purpose' => 'Mục đích',
			'flight.info.description' => 'Mô tả',
			'flight.info.belowMinimum' => 'Flight chưa đủ số người tối thiểu. Nếu đến hạn tuyển vẫn thiếu, Host có thể hủy Flight.',
			'flight.info.openCourse' => ({required Object name}) => 'Mở chi tiết sân ${name}',
			'flight.banner.requested' => 'Bạn đã gửi yêu cầu. Đang chờ Host duyệt.',
			'flight.banner.member' => 'Bạn đã ở trong Flight này.',
			'flight.banner.full' => 'Flight đã đủ chỗ.',
			'flight.banner.closed' => 'Host đã ngừng nhận người.',
			'flight.banner.cancelled' => ({required Object time}) => 'Flight đã hủy lúc ${time}.',
			'flight.banner.cancelReason' => ({required Object reason}) => 'Lý do: ${reason}',
			'flight.banner.completed' => 'Flight đã chơi xong.',
			'flight.banner.attendanceRecorded' => ({required Object name, required Object time}) => 'Host ${name} ghi nhận lúc ${time}.',
			'flight.banner.attendanceDue' => 'Đã qua giờ chơi. Host cần ghi nhận ai đã chơi.',
			'flight.requests.title' => ({required Object count}) => 'Yêu cầu tham gia (${count})',
			'flight.requests.noHandicap' => 'Chưa khai handicap',
			'flight.requests.handicap' => ({required Object value}) => 'Handicap ${value}',
			'flight.requests.sentAt' => ({required Object time}) => 'Gửi lúc ${time}',
			'flight.requests.accept' => 'Duyệt',
			'flight.requests.decline' => 'Từ chối',
			'flight.requests.accepted' => ({required Object name}) => 'Đã duyệt ${name}.',
			'flight.requests.declined' => ({required Object name}) => 'Đã từ chối ${name}.',
			'flight.members.title' => ({required Object accepted, required Object capacity}) => 'Thành viên (${accepted}/${capacity})',
			'flight.members.host' => 'Host',
			'flight.members.you' => 'Bạn',
			'flight.members.call' => ({required Object phone}) => 'Gọi ${phone}',
			'flight.members.callError' => 'Không mở được trình gọi điện.',
			'flight.members.hidden.not_member' => 'Số điện thoại chỉ hiện với thành viên Flight.',
			'flight.members.hidden.not_consented' => 'Người này chưa đồng ý chia sẻ số điện thoại.',
			'flight.members.attended' => 'Đã chơi',
			'flight.members.noShow' => 'Vắng mặt',
			'flight.action.requestJoin' => 'Xin vào Flight',
			'flight.action.cancelRequest' => 'Hủy yêu cầu',
			'flight.action.withdraw' => 'Rút khỏi Flight',
			'flight.action.menu' => 'Tùy chọn của Host',
			'flight.action.edit' => 'Sửa Flight',
			'flight.action.close' => 'Đóng tuyển',
			'flight.action.reopen' => 'Mở tuyển lại',
			'flight.action.cancel' => 'Hủy Flight',
			'flight.action.keep' => 'Không',
			'flight.action.recordAttendance' => 'Ghi nhận buổi chơi',
			'flight.action.editAttendance' => 'Sửa ghi nhận buổi chơi',
			'flight.join.title' => 'Xin vào Flight',
			'flight.join.messageLabel' => 'Lời nhắn cho Host (không bắt buộc)',
			'flight.join.messageHint' => 'Ví dụ: mình chơi khoảng 18 gậy',
			'flight.join.send' => 'Gửi yêu cầu',
			'flight.join.sent' => 'Đã gửi yêu cầu. Chờ Host duyệt.',
			'flight.cancelRequest.done' => 'Đã hủy yêu cầu.',
			'flight.withdraw.title' => 'Rút khỏi Flight?',
			'flight.withdraw.body' => 'Chỗ của bạn sẽ mở lại cho người khác. Host sẽ được báo.',
			'flight.withdraw.policy' => ({required Object policy}) => 'Chính sách hủy của sân: ${policy}',
			'flight.withdraw.confirm' => 'Rút khỏi Flight',
			'flight.withdraw.done' => 'Bạn đã rút khỏi Flight.',
			'flight.withdraw.reasonLabel' => 'Lý do (không bắt buộc)',
			'flight.withdraw.reasonHint' => 'Ví dụ: bận việc đột xuất',
			'flight.close.title' => 'Đóng tuyển?',
			'flight.close.body' => 'Flight sẽ không nhận thêm người và các yêu cầu đang chờ sẽ bị từ chối. Không mở lại được.',
			'flight.close.confirm' => 'Đóng tuyển',
			'flight.close.done' => 'Đã đóng tuyển.',
			'flight.reopen.title' => 'Mở tuyển lại?',
			'flight.reopen.body' => 'Xác nhận của sân sẽ bị hủy và Flight quay về Đang tuyển. Bạn sẽ cần gửi lại yêu cầu cho sân.',
			'flight.reopen.confirm' => 'Mở tuyển lại',
			'flight.reopen.done' => 'Đã mở tuyển lại.',
			'flight.cancel.title' => 'Hủy Flight?',
			'flight.cancel.body' => 'Mọi thành viên sẽ được báo. Không hoàn tác được.',
			'flight.cancel.reasonLabel' => 'Lý do hủy',
			'flight.cancel.reasonHint' => 'Ví dụ: trời mưa lớn',
			'flight.cancel.confirm' => 'Hủy Flight',
			'flight.cancel.done' => 'Đã hủy Flight.',
			'flight.cancel.reasonRequired' => 'Nhập lý do hủy.',
			'flight.courseRequest.title' => 'Yêu cầu sân',
			'flight.courseRequest.none' => 'Chưa gửi yêu cầu sân',
			'flight.courseRequest.noneHint' => 'Có thể gửi trước khi đủ người. Sân xác nhận theo khung giờ tiếp nhận.',
			'flight.courseRequest.send' => 'Gửi yêu cầu sân',
			'flight.courseRequest.resend' => 'Gửi lại yêu cầu',
			'flight.courseRequest.wantedTime' => ({required Object time}) => 'Giờ mong muốn: ${time}',
			'flight.courseRequest.pendingHint' => 'Sân sẽ xác nhận, từ chối hoặc đề xuất giờ khác.',
			'flight.courseRequest.confirmedAt' => ({required Object time}) => 'Sân đã xác nhận lúc ${time}',
			'flight.courseRequest.confirmed' => 'Sân đã xác nhận',
			'flight.courseRequest.viaAdmin' => 'FlyGolf xác nhận thay sân',
			'flight.courseRequest.rejected' => 'Sân từ chối yêu cầu.',
			'flight.courseRequest.rejectedHint' => 'Bạn có thể gửi lại hoặc liên hệ sân.',
			'flight.courseRequest.proposed' => ({required Object proposed, required Object requested}) => 'Sân đề xuất ${proposed} thay cho ${requested}',
			'flight.courseRequest.partnerNote' => ({required Object note}) => '“${note}”',
			'flight.courseRequest.respondedAt' => ({required Object time}) => 'Phản hồi lúc ${time}',
			'flight.courseRequest.waitingHost' => 'Đang chờ Host trả lời giờ mới.',
			'flight.courseRequest.acceptProposal' => 'Nhận giờ mới',
			'flight.courseRequest.declineProposal' => 'Không nhận',
			'flight.courseRequest.cancelled' => 'Đã hủy yêu cầu',
			'flight.courseRequest.invalidState' => 'Yêu cầu sân vừa thay đổi. Đã tải lại thông tin mới nhất.',
			'flight.courseRequest.accept.title' => 'Nhận giờ mới?',
			'flight.courseRequest.accept.body' => ({required Object time}) => 'Giờ Flight sẽ đổi sang ${time}. Thành viên trong Flight sẽ được báo.',
			'flight.courseRequest.accept.confirm' => 'Nhận giờ mới',
			'flight.courseRequest.accept.done' => 'Đã nhận giờ mới. Thành viên sẽ được báo.',
			'flight.courseRequest.decline.title' => 'Không nhận giờ mới?',
			'flight.courseRequest.decline.body' => 'Yêu cầu bị hủy, bạn có thể gửi yêu cầu mới.',
			'flight.courseRequest.decline.confirm' => 'Không nhận giờ mới',
			'flight.courseRequest.decline.done' => 'Đã không nhận giờ mới. Yêu cầu sân đã hủy.',
			'flight.courseRequest.sheet.title' => ({required Object course}) => 'Gửi yêu cầu cho ${course}',
			'flight.courseRequest.sheet.wantedTime' => 'Giờ mong muốn',
			'flight.courseRequest.sheet.players' => 'Số người dự kiến',
			'flight.courseRequest.sheet.playersValue' => ({required Object capacity, required Object accepted}) => '${capacity} (hiện có ${accepted})',
			'flight.courseRequest.sheet.noteLabel' => 'Ghi chú cho sân (không bắt buộc)',
			'flight.courseRequest.sheet.noteHint' => 'Ví dụ: cần thuê xe điện',
			'flight.courseRequest.sheet.noteCount' => ({required Object count, required Object max}) => '${count}/${max} ký tự',
			'flight.courseRequest.sheet.noteTooLong' => ({required Object max, required Object count}) => 'Ghi chú tối đa ${max} ký tự (đang có ${count}).',
			'flight.courseRequest.sheet.consent' => 'Đồng ý để sân thấy số điện thoại của tôi để liên hệ xác nhận',
			'flight.courseRequest.sheet.consentRequired' => 'Cần đồng ý để sân liên hệ xác nhận yêu cầu.',
			'flight.courseRequest.sheet.info' => 'Đây là yêu cầu, chưa phải đặt chỗ. Sân sẽ xác nhận, từ chối hoặc đề xuất giờ khác.',
			'flight.courseRequest.sheet.submit' => 'Gửi yêu cầu',
			'flight.courseRequest.sheet.sending' => 'Đang gửi…',
			'flight.courseRequest.sheet.done' => 'Đã gửi yêu cầu cho sân.',
			'createFlight.title' => 'Tạo Flight',
			'createFlight.editTitle' => 'Sửa Flight',
			'createFlight.course' => 'Sân',
			'createFlight.pickCourse' => 'Chọn sân',
			'createFlight.courseClosed' => 'Sân đang tạm đóng, chưa tạo Flight được.',
			'createFlight.date' => 'Ngày chơi',
			'createFlight.time' => 'Giờ dự kiến',
			'createFlight.intake' => ({required Object windows}) => 'Sân nhận yêu cầu ${windows}',
			'createFlight.noIntake' => 'Sân chưa công bố khung giờ nhận yêu cầu ngày này.',
			'createFlight.audience' => 'Đối tượng',
			'createFlight.capacity' => 'Số chỗ (kể cả bạn)',
			'createFlight.minPlayers' => 'Tối thiểu để chơi',
			'createFlight.companions' => 'Số người đi cùng bạn',
			'createFlight.companionsHint' => 'Người bạn rủ sẵn, không cần xin vào.',
			'createFlight.courseLimits' => ({required Object min, required Object max}) => 'Sân cho phép ${min}–${max} người',
			'createFlight.decrease' => ({required Object label}) => 'Giảm ${label}',
			'createFlight.increase' => ({required Object label}) => 'Tăng ${label}',
			'createFlight.deadline' => 'Hạn tuyển',
			'createFlight.deadlineHint' => 'Sau hạn này Flight không nhận thêm người.',
			'createFlight.purpose' => 'Mục đích',
			'createFlight.description' => 'Mô tả (không bắt buộc)',
			'createFlight.descriptionHint' => 'Ví dụ: chơi vui, đi bộ, không cá cược',
			'createFlight.courseInfo' => 'Thông tin sân',
			'createFlight.conditions' => 'Điều kiện',
			'createFlight.cancelPolicy' => 'Chính sách hủy',
			'createFlight.submit' => 'Tạo Flight',
			'createFlight.save' => 'Lưu thay đổi',
			'createFlight.created' => 'Đã tạo Flight.',
			'createFlight.saved' => 'Đã lưu thay đổi.',
			'createFlight.noChanges' => 'Chưa có thay đổi nào.',
			'createFlight.scheduleNote' => ({required Object minutes}) => 'Đổi sân, đổi ngày hoặc dời giờ quá ${minutes} phút là đổi lịch: thành viên sẽ được báo lịch mới.',
			'createFlight.scheduleChange.title' => 'Đổi lịch Flight?',
			'createFlight.scheduleChange.body' => ({required Object what}) => 'Bạn đổi ${what}. Thành viên đã vào Flight sẽ nhận thông báo lịch mới.',
			'createFlight.scheduleChange.courseRequest' => 'Yêu cầu sân hiện tại sẽ bị hủy. Sau khi lưu, hãy gửi lại yêu cầu cho lịch mới.',
			'createFlight.scheduleChange.course' => 'sân',
			'createFlight.scheduleChange.day' => 'ngày',
			'createFlight.scheduleChange.time' => 'giờ',
			'createFlight.scheduleChange.confirm' => 'Đổi lịch và lưu',
			'createFlight.scheduleChange.review' => 'Xem lại',
			'createFlight.staleReloaded' => 'Flight vừa được người khác sửa. Đã tải lại, kiểm tra rồi lưu lại.',
			'createFlight.error.tooSoon' => ({required Object hours}) => 'Giờ chơi phải sau hiện tại ít nhất ${hours} giờ.',
			'createFlight.error.deadlineAfterTee' => 'Hạn tuyển phải trước giờ chơi.',
			'createFlight.error.deadlinePast' => 'Hạn tuyển phải sau hiện tại.',
			'createFlight.error.minAboveCapacity' => 'Tối thiểu không được lớn hơn số chỗ.',
			'createFlight.error.capacityBelowMembers' => ({required Object count}) => 'Số chỗ không được ít hơn ${count} người đang có.',
			'createFlight.error.pickCourse' => 'Chọn sân.',
			'createFlight.error.pickPurpose' => 'Chọn mục đích.',
			'purpose.social' => 'Giao lưu',
			'purpose.practice' => 'Luyện tập',
			'purpose.competitive' => 'Thi đấu',
			'tabs.index' => 'Khám phá',
			'tabs.flights' => 'Flight',
			'tabs.trips' => 'Chuyến',
			'tabs.notifications' => 'Thông báo',
			'tabs.profile' => 'Hồ sơ',
			'tabs.badge' => ({required Object count}) => '${count} mục mới',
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
			'profile.privacy' => 'Quyền riêng tư',
			'profile.sharePhone' => 'Chia sẻ số điện thoại',
			'profile.sharePhoneHint' => 'Thành viên cùng Flight thấy số của bạn để liên lạc. Người ngoài Flight không thấy.',
			'profile.blocked' => 'Người đã chặn',
			'placeholder.trips.title' => 'Chuyến của tôi',
			'placeholder.trips.task' => 'T18 · 21/12',
			'placeholder.trips.items.0' => 'Sắp tới, Đã chơi, Đã hủy',
			'placeholder.trips.items.1' => 'Hủy hoặc rút khỏi Flight',
			'placeholder.trips.items.2' => 'Xác nhận đổi giờ',
			'placeholder.trips.items.3' => 'Ghi nhận đã chơi',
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
			'errors.field.teeTime.INVALID' => 'Giờ chơi không hợp lệ.',
			'errors.field.teeTime.TOO_SOON' => 'Giờ chơi quá gần hiện tại. Chọn giờ muộn hơn.',
			'errors.field.recruitDeadline.INVALID' => 'Hạn tuyển phải trước giờ chơi.',
			'errors.field.recruitDeadline.TOO_SOON' => 'Hạn tuyển phải sau hiện tại.',
			'errors.field.capacity.MIN' => 'Số chỗ không được ít hơn số người đang có.',
			'errors.field.minPlayers.INVALID' => 'Tối thiểu phải từ 2 và không lớn hơn số chỗ.',
			'errors.field.minPlayers.MIN' => 'Tối thiểu thấp hơn mức sân cho phép.',
			'errors.field.minPlayers.MAX' => 'Tối thiểu lớn hơn số chỗ.',
			'errors.field.companionsCount.INVALID' => 'Số người đi cùng phải nhỏ hơn số chỗ.',
			'errors.field.purpose.INVALID' => 'Mục đích không hợp lệ. Chọn lại.',
			'errors.field.purpose.REQUIRED' => 'Chọn mục đích.',
			'errors.field.description.MAX' => 'Mô tả tối đa 500 ký tự.',
			'errors.field.message.MAX' => 'Lời nhắn tối đa 300 ký tự.',
			'errors.field.reason.REQUIRED' => 'Nhập lý do hủy.',
			'errors.field.reason.MAX' => 'Lý do tối đa 300 ký tự.',
			'notifications.title' => 'Thông báo',
			'notifications.readAll' => 'Đọc tất cả',
			'notifications.unread' => 'Chưa đọc',
			'notifications.emptyTitle' => 'Chưa có thông báo',
			'notifications.empty' => 'Khi Host duyệt bạn, sân xác nhận hay Flight đổi lịch, thông báo sẽ hiện ở đây.',
			'notifications.loadMoreError' => 'Chưa tải thêm được thông báo.',
			'notifications.reason' => ({required Object reason}) => 'Lý do: ${reason}',
			'notifications.proposed' => ({required Object time}) => 'Giờ sân đề xuất: ${time}',
			'notifications.typeUnknown' => 'Có cập nhật mới về Flight của bạn',
			'notifications.type.member_requested' => 'Có người xin vào Flight của bạn',
			'notifications.type.member_accepted' => 'Host đã duyệt bạn vào Flight',
			'notifications.type.member_declined' => 'Host chưa duyệt yêu cầu xin vào của bạn',
			'notifications.type.member_declined_expired' => 'Yêu cầu xin vào đã hết hạn do Flight hết hạn tuyển',
			'notifications.type.member_withdrawn' => 'Một thành viên đã rút khỏi Flight của bạn',
			'notifications.type.flight_cancelled' => 'Flight đã bị huỷ',
			'notifications.type.flight_schedule_changed' => 'Host đã đổi lịch Flight',
			'notifications.type.flight_reminder_24h' => 'Flight của bạn diễn ra trong 24 giờ tới',
			'notifications.type.recruitment_expired' => 'Flight của bạn đã hết hạn tuyển',
			'notifications.type.course_request_new' => 'Có yêu cầu sân mới',
			'notifications.type.course_request_confirmed' => 'Sân đã xác nhận Flight',
			'notifications.type.course_request_rejected' => 'Sân đã từ chối yêu cầu sân',
			'notifications.type.course_request_proposed_time' => 'Sân đề xuất giờ khác',
			'notifications.type.course_request_proposal_accepted' => 'Host đã nhận giờ sân đề xuất',
			'notifications.type.course_request_revoked' => 'Sân đã thu hồi xác nhận',
			'notifications.type.course_request_cancelled_by_host' => 'Host đã huỷ yêu cầu sân',
			'trips.title' => 'Chuyến của tôi',
			'trips.tabsLabel' => 'Nhóm chuyến',
			'trips.tab.upcoming' => 'Sắp tới',
			'trips.tab.played' => 'Đã chơi',
			'trips.tab.cancelled' => 'Đã hủy',
			'trips.needsYou' => 'Cần bạn xử lý',
			'trips.others' => 'Chuyến khác',
			'trips.role.host' => 'Bạn là Host',
			'trips.role.member' => 'Bạn đã tham gia',
			'trips.role.requested' => 'Chờ Host duyệt',
			'trips.action.course_change_proposed' => 'Sân đề xuất giờ khác: đồng ý hoặc từ chối',
			'trips.action.reconfirm_change' => 'Host đã đổi lịch: xác nhận bạn còn tham gia',
			'trips.action.record_attendance' => 'Ghi nhận ai đã chơi',
			'trips.people' => ({required Object accepted, required Object capacity}) => '${accepted}/${capacity} người',
			'trips.notRecorded' => 'Chưa ghi nhận buổi chơi',
			'trips.youAttended' => 'Bạn: Đã chơi',
			'trips.youNoShow' => 'Bạn: Vắng mặt',
			'trips.recordedBy' => ({required Object name, required Object time}) => '${name} ghi nhận lúc ${time}',
			'trips.flightCancelled' => 'Flight đã hủy',
			'trips.reason' => ({required Object reason}) => 'Lý do: ${reason}',
			'trips.withdrawn' => 'Bạn đã rút khỏi Flight',
			'trips.declined' => 'Không được duyệt',
			'trips.expired' => 'Hết hạn: Host chưa duyệt trước giờ chơi',
			'trips.empty.upcomingTitle' => 'Chưa có chuyến sắp tới',
			'trips.empty.upcoming' => 'Tìm một Flight hợp lịch hoặc tạo Flight mới.',
			'trips.empty.find' => 'Tìm Flight',
			'trips.empty.playedTitle' => 'Chưa có chuyến đã chơi',
			'trips.empty.played' => 'Chuyến đã qua giờ chơi sẽ hiện ở đây.',
			'trips.empty.cancelledTitle' => 'Không có chuyến đã hủy',
			'trips.empty.cancelled' => 'Flight bị hủy, bạn rút hoặc không được duyệt sẽ hiện ở đây.',
			'trips.loadMoreError' => 'Không tải thêm được chuyến.',
			'attendance.title' => 'Ghi nhận buổi chơi',
			'attendance.hint' => 'Chọn Đã chơi hoặc Vắng mặt cho từng người, kể cả bạn.',
			'attendance.editHint' => 'Bạn có thể sửa ghi nhận trong 7 ngày kể từ lần ghi đầu.',
			'attendance.attended' => 'Đã chơi',
			'attendance.noShow' => 'Vắng mặt',
			'attendance.choiceFor' => ({required Object name}) => '${name}: đã chơi hay vắng mặt',
			'attendance.save' => 'Lưu ghi nhận',
			'attendance.saving' => 'Đang lưu…',
			'attendance.saved' => 'Đã lưu ghi nhận buổi chơi.',
			'attendance.membersChanged' => 'Danh sách thành viên vừa thay đổi. Hãy chọn lại.',
			'attendance.notAllowed' => 'Chưa tới giờ chơi hoặc đã quá 7 ngày để sửa ghi nhận.',
			'moderation.memberActions' => ({required Object name}) => 'Tùy chọn cho ${name}',
			'moderation.reportUser' => 'Báo cáo người này',
			_ => null,
		} ?? switch (path) {
			'moderation.blockUser' => 'Chặn người này',
			'moderation.reportUserTitle' => ({required Object name}) => 'Báo cáo ${name}',
			'moderation.reportFlight' => 'Báo cáo Flight',
			'moderation.reportBody' => 'Chọn lý do hoặc mô tả ngắn. Đội ngũ FlyGolf sẽ xem xét; người bị báo cáo không biết ai đã báo cáo.',
			'moderation.reasons.spam' => 'Spam, quảng cáo',
			'moderation.reasons.abuse' => 'Lời lẽ không phù hợp',
			'moderation.reasons.noShow' => 'Hẹn rồi không đến',
			'moderation.reasons.fake' => 'Thông tin giả',
			'moderation.reasons.other' => 'Lý do khác',
			'moderation.detailLabel' => 'Mô tả thêm (không bắt buộc)',
			'moderation.detailHint' => 'Chuyện gì đã xảy ra?',
			'moderation.reasonRequired' => 'Chọn một lý do hoặc nhập mô tả.',
			'moderation.send' => 'Gửi báo cáo',
			'moderation.reported' => 'Đã gửi báo cáo. Cảm ơn bạn.',
			'moderation.blockTitle' => ({required Object name}) => 'Chặn ${name}?',
			'moderation.blockBody' => 'Hai bạn sẽ không thấy Flight của nhau và không xin vào Flight của nhau được. Bạn có thể bỏ chặn trong Hồ sơ.',
			'moderation.blockConfirm' => 'Chặn',
			'moderation.blocked' => ({required Object name}) => 'Đã chặn ${name}.',
			'moderation.blockedTitle' => 'Người đã chặn',
			'moderation.blockedLead' => 'Những người này không thấy Flight của bạn và bạn không thấy Flight của họ.',
			'moderation.blockedEmptyTitle' => 'Bạn chưa chặn ai',
			'moderation.blockedEmpty' => 'Khi chặn một người từ Chi tiết Flight, người đó sẽ hiện ở đây.',
			'moderation.blockedAt' => ({required Object time}) => 'Chặn lúc ${time}',
			'moderation.unblock' => 'Bỏ chặn',
			'moderation.unblockTitle' => ({required Object name}) => 'Bỏ chặn ${name}?',
			'moderation.unblockBody' => 'Hai bạn sẽ lại thấy Flight của nhau.',
			_ => null,
		};
	}
}
