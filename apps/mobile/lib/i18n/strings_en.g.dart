///
/// Generated file. Do not edit.
///
// coverage:ignore-file
// ignore_for_file: type=lint, unused_import
// dart format off

import 'package:flutter/widgets.dart';
import 'package:intl/intl.dart';
import 'package:slang/generated.dart';
import 'strings.g.dart';

// Path: <root>
class TranslationsEn extends Translations with BaseTranslations<AppLocale, Translations> {
	/// You can call this constructor and build your own translation instance of this locale.
	/// Constructing via the enum [AppLocale.build] is preferred.
	TranslationsEn({Map<String, Node>? overrides, PluralResolver? cardinalResolver, PluralResolver? ordinalResolver, TranslationMetadata<AppLocale, Translations>? meta})
		: assert(overrides == null, 'Set "translation_overrides: true" in order to enable this feature.'),
		  _meta = meta ?? TranslationMetadata(
		    locale: AppLocale.en,
		    overrides: overrides ?? {},
		    cardinalResolver: cardinalResolver,
		    ordinalResolver: ordinalResolver,
		  ),
		  super(cardinalResolver: cardinalResolver, ordinalResolver: ordinalResolver) {
		_meta.setFlatMapFunction(_flatMapFunction);
	}

	/// Metadata for the translations of <en>.
	final TranslationMetadata<AppLocale, Translations> _meta;
	@override TranslationMetadata<AppLocale, Translations> get $meta => _meta;

	/// Access flat map
	@override dynamic operator[](String key) => _meta.getTranslation(key) ?? super[key];

	late final TranslationsEn _root = this; // ignore: unused_field

	@override 
	TranslationsEn $copyWith({TranslationMetadata<AppLocale, Translations>? meta}) => TranslationsEn(meta: meta ?? this.$meta);

	// Translations
	@override late final _Translations$common$en common = _Translations$common$en._(_root);
	@override late final _Translations$language$en language = _Translations$language$en._(_root);
	@override late final _Translations$boot$en boot = _Translations$boot$en._(_root);
	@override late final _Translations$screenState$en screenState = _Translations$screenState$en._(_root);
	@override late final _Translations$statusTag$en statusTag = _Translations$statusTag$en._(_root);
	@override late final _Translations$dataSource$en dataSource = _Translations$dataSource$en._(_root);
	@override late final _Translations$weekday$en weekday = _Translations$weekday$en._(_root);
	@override late final _Translations$explore$en explore = _Translations$explore$en._(_root);
	@override late final _Translations$course$en course = _Translations$course$en._(_root);
	@override late final _Translations$tabs$en tabs = _Translations$tabs$en._(_root);
	@override late final _Translations$auth$en auth = _Translations$auth$en._(_root);
	@override late final _Translations$legal$en legal = _Translations$legal$en._(_root);
	@override late final _Translations$onboarding$en onboarding = _Translations$onboarding$en._(_root);
	@override late final _Translations$profile$en profile = _Translations$profile$en._(_root);
	@override late final _Translations$placeholder$en placeholder = _Translations$placeholder$en._(_root);
	@override late final _Translations$validation$en validation = _Translations$validation$en._(_root);
	@override late final _Translations$errors$en errors = _Translations$errors$en._(_root);
}

// Path: common
class _Translations$common$en extends Translations$common$vi {
	_Translations$common$en._(TranslationsEn root) : this._root = root, super.internal(root);

	final TranslationsEn _root; // ignore: unused_field

	// Translations
	@override String get back => 'Back';
	@override String get retry => 'Retry';
	@override String get retrying => 'Retrying…';
	@override String get loading => 'Loading…';
	@override String get processing => 'Working…';
	@override String get required => 'Required';
	@override String get signOut => 'Sign out';
	@override String get signingOut => 'Signing out…';
}

// Path: language
class _Translations$language$en extends Translations$language$vi {
	_Translations$language$en._(TranslationsEn root) : this._root = root, super.internal(root);

	final TranslationsEn _root; // ignore: unused_field

	// Translations
	@override String get label => 'Language';
	@override String get vi => 'Tiếng Việt';
	@override String get en => 'English';
}

// Path: boot
class _Translations$boot$en extends Translations$boot$vi {
	_Translations$boot$en._(TranslationsEn root) : this._root = root, super.internal(root);

	final TranslationsEn _root; // ignore: unused_field

	// Translations
	@override String get loading => 'Opening FlyGolf…';
	@override String get errorTitle => 'Couldn\'t open your account';
}

// Path: screenState
class _Translations$screenState$en extends Translations$screenState$vi {
	_Translations$screenState$en._(TranslationsEn root) : this._root = root, super.internal(root);

	final TranslationsEn _root; // ignore: unused_field

	// Translations
	@override String get errorTitle => 'Couldn\'t load';
}

// Path: statusTag
class _Translations$statusTag$en extends Translations$statusTag$vi {
	_Translations$statusTag$en._(TranslationsEn root) : this._root = root, super.internal(root);

	final TranslationsEn _root; // ignore: unused_field

	// Translations
	@override String a11y({required Object label}) => 'Status: ${label}';
	@override late final _Translations$statusTag$flight$en flight = _Translations$statusTag$flight$en._(_root);
	@override late final _Translations$statusTag$courseRequest$en courseRequest = _Translations$statusTag$courseRequest$en._(_root);
	@override late final _Translations$statusTag$course$en course = _Translations$statusTag$course$en._(_root);
}

// Path: dataSource
class _Translations$dataSource$en extends Translations$dataSource$vi {
	_Translations$dataSource$en._(TranslationsEn root) : this._root = root, super.internal(root);

	final TranslationsEn _root; // ignore: unused_field

	// Translations
	@override String get partner => 'Course partner';
	@override String get admin => 'Entered by FlyGolf';
	@override String get directory => 'Directory info';
	@override String get platform_default => 'FlyGolf default';
}

// Path: weekday
class _Translations$weekday$en extends Translations$weekday$vi {
	_Translations$weekday$en._(TranslationsEn root) : this._root = root, super.internal(root);

	final TranslationsEn _root; // ignore: unused_field

	// Translations
	@override String get mon => 'Mon';
	@override String get tue => 'Tue';
	@override String get wed => 'Wed';
	@override String get thu => 'Thu';
	@override String get fri => 'Fri';
	@override String get sat => 'Sat';
	@override String get sun => 'Sun';
}

// Path: explore
class _Translations$explore$en extends Translations$explore$vi {
	_Translations$explore$en._(TranslationsEn root) : this._root = root, super.internal(root);

	final TranslationsEn _root; // ignore: unused_field

	// Translations
	@override String get title => 'Explore courses';
	@override String get searchLabel => 'Search courses';
	@override String get searchPlaceholder => 'Search by course name';
	@override String get clearSearch => 'Clear search';
	@override String get areaFilter => 'Filter by area';
	@override String get allAreas => 'All';
	@override String get emptyTitle => 'No matching courses';
	@override String emptyQueryArea({required Object query, required Object area}) => 'No course named "${query}" in ${area}. Try removing the area filter or another keyword.';
	@override String emptyQuery({required Object query}) => 'No course named "${query}". Try another keyword.';
	@override String emptyArea({required Object area}) => 'No courses in ${area} yet.';
	@override String get emptyAll => 'No courses have been published yet.';
	@override String get showAllAreas => 'Show all areas';
	@override String get loadError => 'Couldn\'t load courses';
	@override String get loadMoreError => 'Couldn\'t load more. Tap to try again.';
}

// Path: course
class _Translations$course$en extends Translations$course$vi {
	_Translations$course$en._(TranslationsEn root) : this._root = root, super.internal(root);

	final TranslationsEn _root; // ignore: unused_field

	// Translations
	@override String areaHoles({required Object area, required Object holes}) => '${area} · ${holes} holes';
	@override String holes({required Object holes}) => '${holes} holes';
	@override String get verified => 'Verified partner';
	@override String get directory => 'Directory info';
	@override String get maintenanceSoon => 'Maintenance within the next 7 days';
	@override String get priceFrom => 'Reference price from';
	@override String get perPerson => '/person';
	@override String get noPrice => 'No reference price yet';
	@override String updatedAt({required Object time, required Object source}) => 'Updated ${time} · ${source}';
	@override String statusUpdatedAt({required Object time}) => 'Status updated ${time}';
	@override String statusUpdatedAtSource({required Object time, required Object source}) => 'Status updated ${time} · ${source}';
	@override late final _Translations$course$detail$en detail = _Translations$course$detail$en._(_root);
}

// Path: tabs
class _Translations$tabs$en extends Translations$tabs$vi {
	_Translations$tabs$en._(TranslationsEn root) : this._root = root, super.internal(root);

	final TranslationsEn _root; // ignore: unused_field

	// Translations
	@override String get index => 'Explore';
	@override String get flights => 'Flights';
	@override String get trips => 'Trips';
	@override String get notifications => 'Alerts';
	@override String get profile => 'Profile';
}

// Path: auth
class _Translations$auth$en extends Translations$auth$vi {
	_Translations$auth$en._(TranslationsEn root) : this._root = root, super.internal(root);

	final TranslationsEn _root; // ignore: unused_field

	// Translations
	@override late final _Translations$auth$login$en login = _Translations$auth$login$en._(_root);
	@override late final _Translations$auth$otp$en otp = _Translations$auth$otp$en._(_root);
	@override late final _Translations$auth$register$en register = _Translations$auth$register$en._(_root);
}

// Path: legal
class _Translations$legal$en extends Translations$legal$vi {
	_Translations$legal$en._(TranslationsEn root) : this._root = root, super.internal(root);

	final TranslationsEn _root; // ignore: unused_field

	// Translations
	@override String version({required Object version}) => 'Version ${version}';
	@override late final _Translations$legal$terms$en terms = _Translations$legal$terms$en._(_root);
	@override late final _Translations$legal$privacy$en privacy = _Translations$legal$privacy$en._(_root);
}

// Path: onboarding
class _Translations$onboarding$en extends Translations$onboarding$vi {
	_Translations$onboarding$en._(TranslationsEn root) : this._root = root, super.internal(root);

	final TranslationsEn _root; // ignore: unused_field

	// Translations
	@override late final _Translations$onboarding$profile$en profile = _Translations$onboarding$profile$en._(_root);
}

// Path: profile
class _Translations$profile$en extends Translations$profile$vi {
	_Translations$profile$en._(TranslationsEn root) : this._root = root, super.internal(root);

	final TranslationsEn _root; // ignore: unused_field

	// Translations
	@override String get title => 'Profile';
	@override String area({required Object area}) => 'Area: ${area}';
	@override String handicap({required Object value}) => 'Self-reported handicap: ${value}';
	@override String get devKit => 'Component kit (dev)';
	@override List<String> get todo => [
		'Edit profile',
		'Share phone number',
		'Blocked list',
		'Request account deletion',
	];
}

// Path: placeholder
class _Translations$placeholder$en extends Translations$placeholder$vi {
	_Translations$placeholder$en._(TranslationsEn root) : this._root = root, super.internal(root);

	final TranslationsEn _root; // ignore: unused_field

	// Translations
	@override late final _Translations$placeholder$flights$en flights = _Translations$placeholder$flights$en._(_root);
	@override late final _Translations$placeholder$trips$en trips = _Translations$placeholder$trips$en._(_root);
	@override late final _Translations$placeholder$notifications$en notifications = _Translations$placeholder$notifications$en._(_root);
	@override late final _Translations$placeholder$createFlight$en createFlight = _Translations$placeholder$createFlight$en._(_root);
}

// Path: validation
class _Translations$validation$en extends Translations$validation$vi {
	_Translations$validation$en._(TranslationsEn root) : this._root = root, super.internal(root);

	final TranslationsEn _root; // ignore: unused_field

	// Translations
	@override late final _Translations$validation$phone$en phone = _Translations$validation$phone$en._(_root);
	@override late final _Translations$validation$handicap$en handicap = _Translations$validation$handicap$en._(_root);
	@override late final _Translations$validation$avatar$en avatar = _Translations$validation$avatar$en._(_root);
}

// Path: errors
class _Translations$errors$en extends Translations$errors$vi {
	_Translations$errors$en._(TranslationsEn root) : this._root = root, super.internal(root);

	final TranslationsEn _root; // ignore: unused_field

	// Translations
	@override String get unknown => 'Something went wrong. Please try again.';
	@override late final _Translations$errors$code$en code = _Translations$errors$code$en._(_root);
	@override late final _Translations$errors$rateLimited$en rateLimited = _Translations$errors$rateLimited$en._(_root);
	@override late final _Translations$errors$field$en field = _Translations$errors$field$en._(_root);
}

// Path: statusTag.flight
class _Translations$statusTag$flight$en extends Translations$statusTag$flight$vi {
	_Translations$statusTag$flight$en._(TranslationsEn root) : this._root = root, super.internal(root);

	final TranslationsEn _root; // ignore: unused_field

	// Translations
	@override String get draft => 'Draft';
	@override String get recruiting => 'Recruiting';
	@override String get ready => 'Full';
	@override String get confirmed => 'Course confirmed';
	@override String get completed => 'Played';
	@override String get cancelled => 'Cancelled';
}

// Path: statusTag.courseRequest
class _Translations$statusTag$courseRequest$en extends Translations$statusTag$courseRequest$vi {
	_Translations$statusTag$courseRequest$en._(TranslationsEn root) : this._root = root, super.internal(root);

	final TranslationsEn _root; // ignore: unused_field

	// Translations
	@override String get pending => 'Awaiting course';
	@override String get confirmed => 'Course confirmed';
	@override String get rejected => 'Course declined';
	@override String get change_requested => 'New time proposed';
	@override String get cancelled => 'Request cancelled';
}

// Path: statusTag.course
class _Translations$statusTag$course$en extends Translations$statusTag$course$vi {
	_Translations$statusTag$course$en._(TranslationsEn root) : this._root = root, super.internal(root);

	final TranslationsEn _root; // ignore: unused_field

	// Translations
	@override String get active => 'Open';
	@override String get limited => 'Limited';
	@override String get closed => 'Temporarily closed';
}

// Path: course.detail
class _Translations$course$detail$en extends Translations$course$detail$vi {
	_Translations$course$detail$en._(TranslationsEn root) : this._root = root, super.internal(root);

	final TranslationsEn _root; // ignore: unused_field

	// Translations
	@override String get title => 'Course details';
	@override String photo({required Object name}) => 'Photo of ${name}';
	@override String get noPhoto => 'No photos yet';
	@override String get openingHours => 'Opening hours';
	@override String get noOpeningHours => 'No opening hours yet';
	@override String get contact => 'Contact';
	@override String call({required Object phone}) => 'Call ${phone}';
	@override String get callError => 'Couldn\'t open the phone app.';
	@override String get directions => 'Directions';
	@override String get directionsHint => 'Opens a maps app';
	@override String get directionsError => 'Couldn\'t open a maps app.';
	@override String get intakeTitle => 'Request hours';
	@override String get intakeNote => 'The course confirms each request. This is not an instant booking.';
	@override String get maintenanceTitle => 'Maintenance';
	@override String maintenanceRange({required Object from, required Object to}) => '${from} – ${to}';
	@override String maintenanceFrom({required Object from}) => 'From ${from}';
	@override String get closedTitle => 'Course temporarily closed';
	@override String get unverifiedNote => 'This course has no partner on FlyGolf yet. Details may be out of date; FlyGolf will contact the course for your requests.';
	@override String get pricesTitle => 'Reference prices and conditions';
	@override String get noPrices => 'This course has no reference prices or conditions yet.';
	@override late final _Translations$course$detail$audience$en audience = _Translations$course$detail$audience$en._(_root);
	@override String get price => 'Reference price';
	@override String pricePerPerson({required Object price}) => '${price}/person';
	@override String get players => 'Players';
	@override String playersRange({required Object min, required Object max}) => '${min}–${max} players, including the Host';
	@override String get eligibility => 'Conditions';
	@override String get cancellation => 'Cancellation';
	@override String get none => 'None';
	@override String configUpdatedAt({required Object time, required Object source}) => 'Updated ${time} · ${source} · Not a committed price';
	@override String get createFlight => 'Create a Flight here';
	@override String get closedNoFlight => 'The course is temporarily closed, so you can\'t create a Flight yet.';
	@override String get notFoundTitle => 'This course is no longer listed';
	@override String get notFoundBody => 'It may have been hidden from the directory.';
	@override String get backToExplore => 'Back to Explore';
	@override String get loadError => 'Couldn\'t load course details';
}

// Path: auth.login
class _Translations$auth$login$en extends Translations$auth$login$vi {
	_Translations$auth$login$en._(TranslationsEn root) : this._root = root, super.internal(root);

	final TranslationsEn _root; // ignore: unused_field

	// Translations
	@override String get title => 'Welcome to FlyGolf';
	@override String get lead => 'Sign in with your phone number. We\'ll send a 6-digit code to confirm. No password needed.';
	@override String get phoneLabel => 'Phone number';
	@override String get phoneHelper => 'Vietnamese mobile number';
	@override String get submit => 'Get OTP code';
	@override String get submitting => 'Sending code…';
}

// Path: auth.otp
class _Translations$auth$otp$en extends Translations$auth$otp$vi {
	_Translations$auth$otp$en._(TranslationsEn root) : this._root = root, super.internal(root);

	final TranslationsEn _root; // ignore: unused_field

	// Translations
	@override String get title => 'Enter the code';
	@override String sentTo({required Object phone}) => 'We sent a 6-digit code to ${phone}.';
	@override String a11yInput({required Object count}) => '6-digit OTP code, ${count} digits entered';
	@override String get verifying => 'Checking…';
	@override String resendIn({required Object time}) => 'Resend code in ${time}';
	@override String get resend => 'Resend code';
	@override String get resending => 'Sending…';
	@override String get changePhone => 'Change phone number';
}

// Path: auth.register
class _Translations$auth$register$en extends Translations$auth$register$vi {
	_Translations$auth$register$en._(TranslationsEn root) : this._root = root, super.internal(root);

	final TranslationsEn _root; // ignore: unused_field

	// Translations
	@override String get title => 'Create account';
	@override String get lead => 'This number doesn\'t have a FlyGolf account yet. Tell us your name to create one.';
	@override String get nameLabel => 'Display name';
	@override String get namePlaceholder => 'e.g. Nguyen Van An';
	@override String get nameHelper => 'Flight members will see this name.';
	@override String nameTooLong({required Object max}) => 'Name can be at most ${max} characters.';
	@override String get termsSection => 'Terms';
	@override String get agreeTerms => 'I agree to the Terms of Use';
	@override String get viewTerms => 'View terms';
	@override String get agreePrivacy => 'I agree to the Privacy Policy';
	@override String get viewPrivacy => 'View policy';
	@override String get submit => 'Create account';
	@override String get submitting => 'Creating account…';
	@override String get submitHint => 'Enter your name and accept both documents to continue';
}

// Path: legal.terms
class _Translations$legal$terms$en extends Translations$legal$terms$vi {
	_Translations$legal$terms$en._(TranslationsEn root) : this._root = root, super.internal(root);

	final TranslationsEn _root; // ignore: unused_field

	// Translations
	@override String get title => 'Terms of Use';
	@override List<dynamic> get sections => [
		_Translations$legal$terms$sections$0$en._(_root),
		_Translations$legal$terms$sections$1$en._(_root),
		_Translations$legal$terms$sections$2$en._(_root),
		_Translations$legal$terms$sections$3$en._(_root),
	];
}

// Path: legal.privacy
class _Translations$legal$privacy$en extends Translations$legal$privacy$vi {
	_Translations$legal$privacy$en._(TranslationsEn root) : this._root = root, super.internal(root);

	final TranslationsEn _root; // ignore: unused_field

	// Translations
	@override String get title => 'Privacy Policy';
	@override List<dynamic> get sections => [
		_Translations$legal$privacy$sections$0$en._(_root),
		_Translations$legal$privacy$sections$1$en._(_root),
		_Translations$legal$privacy$sections$2$en._(_root),
		_Translations$legal$privacy$sections$3$en._(_root),
	];
}

// Path: onboarding.profile
class _Translations$onboarding$profile$en extends Translations$onboarding$profile$vi {
	_Translations$onboarding$profile$en._(TranslationsEn root) : this._root = root, super.internal(root);

	final TranslationsEn _root; // ignore: unused_field

	// Translations
	@override String get title => 'Complete your profile';
	@override String get lead => 'This helps other players get to know you before joining the same Flight.';
	@override String get loadingAreas => 'Loading areas…';
	@override String get pickAvatar => 'Choose a photo';
	@override String get changeAvatar => 'Change photo';
	@override String get cropTitle => 'Crop photo';
	@override String get cropDone => 'Done';
	@override String get cropCancel => 'Cancel';
	@override String get avatarHint => 'Photo is optional. JPG, PNG or WebP, up to 2 MB.';
	@override String get areaSection => 'Where you usually play';
	@override String get noAreas => 'No areas yet. You can leave this empty and choose later.';
	@override String get handicapLabel => 'Handicap (optional)';
	@override String get handicapPlaceholder => 'e.g. 18.5';
	@override String get handicapHelper => 'Self-reported, not an official index. From 0 to 54.';
	@override String get submit => 'Done';
	@override String get submitting => 'Saving…';
	@override String get submitHint => 'Choose an area to continue';
}

// Path: placeholder.flights
class _Translations$placeholder$flights$en extends Translations$placeholder$flights$vi {
	_Translations$placeholder$flights$en._(TranslationsEn root) : this._root = root, super.internal(root);

	final TranslationsEn _root; // ignore: unused_field

	// Translations
	@override String get title => 'Flights';
	@override String get task => 'T11 · Dec 14 (afternoon) – Dec 16 (noon)';
	@override List<String> get items => [
		'List and filters (date, course, open spots)',
		'Flight details',
		'Create a Flight',
		'Request to join, Host approves or declines, leave',
	];
}

// Path: placeholder.trips
class _Translations$placeholder$trips$en extends Translations$placeholder$trips$vi {
	_Translations$placeholder$trips$en._(TranslationsEn root) : this._root = root, super.internal(root);

	final TranslationsEn _root; // ignore: unused_field

	// Translations
	@override String get title => 'My trips';
	@override String get task => 'T18 · Dec 21';
	@override List<String> get items => [
		'Upcoming, Played, Cancelled',
		'Cancel or leave a Flight',
		'Confirm a time change',
		'Mark as played',
	];
}

// Path: placeholder.notifications
class _Translations$placeholder$notifications$en extends Translations$placeholder$notifications$vi {
	_Translations$placeholder$notifications$en._(TranslationsEn root) : this._root = root, super.internal(root);

	final TranslationsEn _root; // ignore: unused_field

	// Translations
	@override String get title => 'Alerts';
	@override String get task => 'T18 · Dec 21';
	@override List<String> get items => [
		'Inbox',
		'Register push token (needs a development build)',
	];
}

// Path: placeholder.createFlight
class _Translations$placeholder$createFlight$en extends Translations$placeholder$createFlight$vi {
	_Translations$placeholder$createFlight$en._(TranslationsEn root) : this._root = root, super.internal(root);

	final TranslationsEn _root; // ignore: unused_field

	// Translations
	@override String get title => 'Create a Flight';
	@override String get task => 'T11 · 14/12 – 16/12';
	@override String course({required Object course}) => 'Course: ${course}';
	@override List<String> get items => [
		'Pick date and time, players, audience',
		'Open the Flight to players',
	];
}

// Path: validation.phone
class _Translations$validation$phone$en extends Translations$validation$phone$vi {
	_Translations$validation$phone$en._(TranslationsEn root) : this._root = root, super.internal(root);

	final TranslationsEn _root; // ignore: unused_field

	// Translations
	@override String get INVALID => 'That number doesn\'t look right. Enter a 10-digit mobile number, e.g. 0912 345 678.';
}

// Path: validation.handicap
class _Translations$validation$handicap$en extends Translations$validation$handicap$vi {
	_Translations$validation$handicap$en._(TranslationsEn root) : this._root = root, super.internal(root);

	final TranslationsEn _root; // ignore: unused_field

	// Translations
	@override String get NOT_NUMBER => 'Handicap must be a number, e.g. 18 or 18.5.';
	@override String get PRECISION => 'Handicap can have at most 1 decimal place.';
	@override String get RANGE => 'Handicap must be between 0 and 54.';
}

// Path: validation.avatar
class _Translations$validation$avatar$en extends Translations$validation$avatar$vi {
	_Translations$validation$avatar$en._(TranslationsEn root) : this._root = root, super.internal(root);

	final TranslationsEn _root; // ignore: unused_field

	// Translations
	@override String get MAX_SIZE => 'Photos can be up to 2 MB. Choose another photo or crop it smaller.';
	@override String get INVALID_TYPE => 'Only JPG, PNG or WebP photos are accepted.';
}

// Path: errors.code
class _Translations$errors$code$en extends Translations$errors$code$vi {
	_Translations$errors$code$en._(TranslationsEn root) : this._root = root, super.internal(root);

	final TranslationsEn _root; // ignore: unused_field

	// Translations
	@override String get NETWORK => 'Can\'t connect. Check your connection and try again.';
	@override String get BAD_REQUEST => 'The request wasn\'t valid. Please try again.';
	@override String get UNAUTHENTICATED => 'Your session has expired. Please sign in again.';
	@override String get FORBIDDEN => 'You don\'t have permission to do this.';
	@override String get NOT_FOUND => 'Not found. It may have been deleted.';
	@override String get VALIDATION_FAILED => 'Some details aren\'t valid. Check the fields you entered.';
	@override String get OUT_OF_COURSE_LIMITS => 'Outside the limits this course allows.';
	@override String get FLIGHT_FULL => 'This Flight is full.';
	@override String get ALREADY_REQUESTED => 'You\'ve already sent this request.';
	@override String get HOST_CANNOT_JOIN => 'Hosts can\'t request to join their own Flight.';
	@override String get RECRUITMENT_CLOSED => 'This Flight is no longer taking players.';
	@override String get COURSE_UNAVAILABLE => 'This course isn\'t taking requests right now.';
	@override String get INVALID_STATE => 'The status has changed. Pull to refresh and try again.';
	@override String get STALE_VERSION => 'This Flight was just changed by someone else. Reload and try again.';
	@override String get RATE_LIMITED => 'You\'re going too fast. Please try again later.';
	@override String get INTERNAL_ERROR => 'The system is having problems. Please try again later.';
}

// Path: errors.rateLimited
class _Translations$errors$rateLimited$en extends Translations$errors$rateLimited$vi {
	_Translations$errors$rateLimited$en._(TranslationsEn root) : this._root = root, super.internal(root);

	final TranslationsEn _root; // ignore: unused_field

	// Translations
	@override String get otpRequest => 'You\'ve requested too many codes. Please try again later.';
	@override String get otpVerify => 'Too many wrong attempts. Please request a new code.';
}

// Path: errors.field
class _Translations$errors$field$en extends Translations$errors$field$vi {
	_Translations$errors$field$en._(TranslationsEn root) : this._root = root, super.internal(root);

	final TranslationsEn _root; // ignore: unused_field

	// Translations
	@override late final _Translations$errors$field$code$en code = _Translations$errors$field$code$en._(_root);
	@override late final _Translations$errors$field$phone$en phone = _Translations$errors$field$phone$en._(_root);
	@override late final _Translations$errors$field$displayName$en displayName = _Translations$errors$field$displayName$en._(_root);
	@override late final _Translations$errors$field$handicap$en handicap = _Translations$errors$field$handicap$en._(_root);
	@override late final _Translations$errors$field$file$en file = _Translations$errors$field$file$en._(_root);
	@override late final _Translations$errors$field$areaId$en areaId = _Translations$errors$field$areaId$en._(_root);
}

// Path: course.detail.audience
class _Translations$course$detail$audience$en extends Translations$course$detail$audience$vi {
	_Translations$course$detail$audience$en._(TranslationsEn root) : this._root = root, super.internal(root);

	final TranslationsEn _root; // ignore: unused_field

	// Translations
	@override String get single_join => 'Join a flight';
	@override String get full_group => 'Full group';
}

// Path: legal.terms.sections.0
class _Translations$legal$terms$sections$0$en extends Translations$legal$terms$sections$0$vi {
	_Translations$legal$terms$sections$0$en._(TranslationsEn root) : this._root = root, super.internal(root);

	final TranslationsEn _root; // ignore: unused_field

	// Translations
	@override String get heading => 'Draft version';
	@override String body({required Object version}) => 'This is a draft (version ${version}) for the trial period. The official text will be published before wider release, and the app will ask you to accept it again.';
}

// Path: legal.terms.sections.1
class _Translations$legal$terms$sections$1$en extends Translations$legal$terms$sections$1$vi {
	_Translations$legal$terms$sections$1$en._(TranslationsEn root) : this._root = root, super.internal(root);

	final TranslationsEn _root; // ignore: unused_field

	// Translations
	@override String get heading => 'What FlyGolf does';
	@override String get body => 'FlyGolf helps golfers find courses, create or join Flights, and send tee time requests to courses. Courses confirm requests themselves; FlyGolf does not hold tee times on their behalf.';
}

// Path: legal.terms.sections.2
class _Translations$legal$terms$sections$2$en extends Translations$legal$terms$sections$2$vi {
	_Translations$legal$terms$sections$2$en._(TranslationsEn root) : this._root = root, super.internal(root);

	final TranslationsEn _root; // ignore: unused_field

	// Translations
	@override String get heading => 'No payments in the app';
	@override String get body => 'FlyGolf does not collect money, take deposits or issue refunds. Prices shown are for reference, with the time they were last updated; the final price is set by the course.';
}

// Path: legal.terms.sections.3
class _Translations$legal$terms$sections$3$en extends Translations$legal$terms$sections$3$vi {
	_Translations$legal$terms$sections$3$en._(TranslationsEn root) : this._root = root, super.internal(root);

	final TranslationsEn _root; // ignore: unused_field

	// Translations
	@override String get heading => 'Conduct';
	@override String get body => 'You are responsible for what you post. Harassment, spam or fraud can be reported and may lead to blocking and account suspension.';
}

// Path: legal.privacy.sections.0
class _Translations$legal$privacy$sections$0$en extends Translations$legal$privacy$sections$0$vi {
	_Translations$legal$privacy$sections$0$en._(TranslationsEn root) : this._root = root, super.internal(root);

	final TranslationsEn _root; // ignore: unused_field

	// Translations
	@override String get heading => 'Draft version';
	@override String body({required Object version}) => 'This is a draft (version ${version}) for the trial period. The official text will be published before wider release.';
}

// Path: legal.privacy.sections.1
class _Translations$legal$privacy$sections$1$en extends Translations$legal$privacy$sections$1$vi {
	_Translations$legal$privacy$sections$1$en._(TranslationsEn root) : this._root = root, super.internal(root);

	final TranslationsEn _root; // ignore: unused_field

	// Translations
	@override String get heading => 'What we store';
	@override String get body => 'Your phone number for sign-in; your name, photo, area and self-reported handicap in your profile; the Flights and course requests you create. FlyGolf does not collect identity documents.';
}

// Path: legal.privacy.sections.2
class _Translations$legal$privacy$sections$2$en extends Translations$legal$privacy$sections$2$vi {
	_Translations$legal$privacy$sections$2$en._(TranslationsEn root) : this._root = root, super.internal(root);

	final TranslationsEn _root; // ignore: unused_field

	// Translations
	@override String get heading => 'Your phone number';
	@override String get body => 'Your phone number is hidden. Only approved members of the same Flight can see it, and only if you turn on sharing in Profile.';
}

// Path: legal.privacy.sections.3
class _Translations$legal$privacy$sections$3$en extends Translations$legal$privacy$sections$3$vi {
	_Translations$legal$privacy$sections$3$en._(TranslationsEn root) : this._root = root, super.internal(root);

	final TranslationsEn _root; // ignore: unused_field

	// Translations
	@override String get heading => 'Deleting your account';
	@override String get body => 'You can request account deletion in Profile. FlyGolf processes requests within 7 days.';
}

// Path: errors.field.code
class _Translations$errors$field$code$en extends Translations$errors$field$code$vi {
	_Translations$errors$field$code$en._(TranslationsEn root) : this._root = root, super.internal(root);

	final TranslationsEn _root; // ignore: unused_field

	// Translations
	@override String get INVALID => 'That code is incorrect.';
	@override String get EXPIRED => 'That code has expired. Please request a new one.';
}

// Path: errors.field.phone
class _Translations$errors$field$phone$en extends Translations$errors$field$phone$vi {
	_Translations$errors$field$phone$en._(TranslationsEn root) : this._root = root, super.internal(root);

	final TranslationsEn _root; // ignore: unused_field

	// Translations
	@override String get INVALID => 'That number doesn\'t look right. Enter a 10-digit mobile number, e.g. 0912 345 678.';
}

// Path: errors.field.displayName
class _Translations$errors$field$displayName$en extends Translations$errors$field$displayName$vi {
	_Translations$errors$field$displayName$en._(TranslationsEn root) : this._root = root, super.internal(root);

	final TranslationsEn _root; // ignore: unused_field

	// Translations
	@override String get REQUIRED => 'Enter a display name.';
	@override String get MAX => 'That name is too long.';
}

// Path: errors.field.handicap
class _Translations$errors$field$handicap$en extends Translations$errors$field$handicap$vi {
	_Translations$errors$field$handicap$en._(TranslationsEn root) : this._root = root, super.internal(root);

	final TranslationsEn _root; // ignore: unused_field

	// Translations
	@override String get INVALID => 'Handicap must be a number, e.g. 18 or 18.5.';
	@override String get PRECISION => 'Handicap can have at most 1 decimal place.';
	@override String get RANGE => 'Handicap must be between 0 and 54.';
}

// Path: errors.field.file
class _Translations$errors$field$file$en extends Translations$errors$field$file$vi {
	_Translations$errors$field$file$en._(TranslationsEn root) : this._root = root, super.internal(root);

	final TranslationsEn _root; // ignore: unused_field

	// Translations
	@override String get REQUIRED => 'Choose a photo.';
	@override String get MAX_SIZE => 'Photos can be up to 2 MB. Choose another photo or crop it smaller.';
	@override String get INVALID_TYPE => 'Only JPG, PNG or WebP photos are accepted.';
}

// Path: errors.field.areaId
class _Translations$errors$field$areaId$en extends Translations$errors$field$areaId$vi {
	_Translations$errors$field$areaId$en._(TranslationsEn root) : this._root = root, super.internal(root);

	final TranslationsEn _root; // ignore: unused_field

	// Translations
	@override String get INVALID => 'That area isn\'t valid. Choose an area again.';
	@override String get NOT_FOUND => 'That area no longer exists. Choose another one.';
}

/// The flat map containing all translations for locale <en>.
/// Only for edge cases! For simple maps, use the map function of this library.
///
/// The Dart AOT compiler has issues with very large switch statements,
/// so the map is split into smaller functions (512 entries each).
extension on TranslationsEn {
	dynamic _flatMapFunction(String path) {
		return switch (path) {
			'common.back' => 'Back',
			'common.retry' => 'Retry',
			'common.retrying' => 'Retrying…',
			'common.loading' => 'Loading…',
			'common.processing' => 'Working…',
			'common.required' => 'Required',
			'common.signOut' => 'Sign out',
			'common.signingOut' => 'Signing out…',
			'language.label' => 'Language',
			'language.vi' => 'Tiếng Việt',
			'language.en' => 'English',
			'boot.loading' => 'Opening FlyGolf…',
			'boot.errorTitle' => 'Couldn\'t open your account',
			'screenState.errorTitle' => 'Couldn\'t load',
			'statusTag.a11y' => ({required Object label}) => 'Status: ${label}',
			'statusTag.flight.draft' => 'Draft',
			'statusTag.flight.recruiting' => 'Recruiting',
			'statusTag.flight.ready' => 'Full',
			'statusTag.flight.confirmed' => 'Course confirmed',
			'statusTag.flight.completed' => 'Played',
			'statusTag.flight.cancelled' => 'Cancelled',
			'statusTag.courseRequest.pending' => 'Awaiting course',
			'statusTag.courseRequest.confirmed' => 'Course confirmed',
			'statusTag.courseRequest.rejected' => 'Course declined',
			'statusTag.courseRequest.change_requested' => 'New time proposed',
			'statusTag.courseRequest.cancelled' => 'Request cancelled',
			'statusTag.course.active' => 'Open',
			'statusTag.course.limited' => 'Limited',
			'statusTag.course.closed' => 'Temporarily closed',
			'dataSource.partner' => 'Course partner',
			'dataSource.admin' => 'Entered by FlyGolf',
			'dataSource.directory' => 'Directory info',
			'dataSource.platform_default' => 'FlyGolf default',
			'weekday.mon' => 'Mon',
			'weekday.tue' => 'Tue',
			'weekday.wed' => 'Wed',
			'weekday.thu' => 'Thu',
			'weekday.fri' => 'Fri',
			'weekday.sat' => 'Sat',
			'weekday.sun' => 'Sun',
			'explore.title' => 'Explore courses',
			'explore.searchLabel' => 'Search courses',
			'explore.searchPlaceholder' => 'Search by course name',
			'explore.clearSearch' => 'Clear search',
			'explore.areaFilter' => 'Filter by area',
			'explore.allAreas' => 'All',
			'explore.emptyTitle' => 'No matching courses',
			'explore.emptyQueryArea' => ({required Object query, required Object area}) => 'No course named "${query}" in ${area}. Try removing the area filter or another keyword.',
			'explore.emptyQuery' => ({required Object query}) => 'No course named "${query}". Try another keyword.',
			'explore.emptyArea' => ({required Object area}) => 'No courses in ${area} yet.',
			'explore.emptyAll' => 'No courses have been published yet.',
			'explore.showAllAreas' => 'Show all areas',
			'explore.loadError' => 'Couldn\'t load courses',
			'explore.loadMoreError' => 'Couldn\'t load more. Tap to try again.',
			'course.areaHoles' => ({required Object area, required Object holes}) => '${area} · ${holes} holes',
			'course.holes' => ({required Object holes}) => '${holes} holes',
			'course.verified' => 'Verified partner',
			'course.directory' => 'Directory info',
			'course.maintenanceSoon' => 'Maintenance within the next 7 days',
			'course.priceFrom' => 'Reference price from',
			'course.perPerson' => '/person',
			'course.noPrice' => 'No reference price yet',
			'course.updatedAt' => ({required Object time, required Object source}) => 'Updated ${time} · ${source}',
			'course.statusUpdatedAt' => ({required Object time}) => 'Status updated ${time}',
			'course.statusUpdatedAtSource' => ({required Object time, required Object source}) => 'Status updated ${time} · ${source}',
			'course.detail.title' => 'Course details',
			'course.detail.photo' => ({required Object name}) => 'Photo of ${name}',
			'course.detail.noPhoto' => 'No photos yet',
			'course.detail.openingHours' => 'Opening hours',
			'course.detail.noOpeningHours' => 'No opening hours yet',
			'course.detail.contact' => 'Contact',
			'course.detail.call' => ({required Object phone}) => 'Call ${phone}',
			'course.detail.callError' => 'Couldn\'t open the phone app.',
			'course.detail.directions' => 'Directions',
			'course.detail.directionsHint' => 'Opens a maps app',
			'course.detail.directionsError' => 'Couldn\'t open a maps app.',
			'course.detail.intakeTitle' => 'Request hours',
			'course.detail.intakeNote' => 'The course confirms each request. This is not an instant booking.',
			'course.detail.maintenanceTitle' => 'Maintenance',
			'course.detail.maintenanceRange' => ({required Object from, required Object to}) => '${from} – ${to}',
			'course.detail.maintenanceFrom' => ({required Object from}) => 'From ${from}',
			'course.detail.closedTitle' => 'Course temporarily closed',
			'course.detail.unverifiedNote' => 'This course has no partner on FlyGolf yet. Details may be out of date; FlyGolf will contact the course for your requests.',
			'course.detail.pricesTitle' => 'Reference prices and conditions',
			'course.detail.noPrices' => 'This course has no reference prices or conditions yet.',
			'course.detail.audience.single_join' => 'Join a flight',
			'course.detail.audience.full_group' => 'Full group',
			'course.detail.price' => 'Reference price',
			'course.detail.pricePerPerson' => ({required Object price}) => '${price}/person',
			'course.detail.players' => 'Players',
			'course.detail.playersRange' => ({required Object min, required Object max}) => '${min}–${max} players, including the Host',
			'course.detail.eligibility' => 'Conditions',
			'course.detail.cancellation' => 'Cancellation',
			'course.detail.none' => 'None',
			'course.detail.configUpdatedAt' => ({required Object time, required Object source}) => 'Updated ${time} · ${source} · Not a committed price',
			'course.detail.createFlight' => 'Create a Flight here',
			'course.detail.closedNoFlight' => 'The course is temporarily closed, so you can\'t create a Flight yet.',
			'course.detail.notFoundTitle' => 'This course is no longer listed',
			'course.detail.notFoundBody' => 'It may have been hidden from the directory.',
			'course.detail.backToExplore' => 'Back to Explore',
			'course.detail.loadError' => 'Couldn\'t load course details',
			'tabs.index' => 'Explore',
			'tabs.flights' => 'Flights',
			'tabs.trips' => 'Trips',
			'tabs.notifications' => 'Alerts',
			'tabs.profile' => 'Profile',
			'auth.login.title' => 'Welcome to FlyGolf',
			'auth.login.lead' => 'Sign in with your phone number. We\'ll send a 6-digit code to confirm. No password needed.',
			'auth.login.phoneLabel' => 'Phone number',
			'auth.login.phoneHelper' => 'Vietnamese mobile number',
			'auth.login.submit' => 'Get OTP code',
			'auth.login.submitting' => 'Sending code…',
			'auth.otp.title' => 'Enter the code',
			'auth.otp.sentTo' => ({required Object phone}) => 'We sent a 6-digit code to ${phone}.',
			'auth.otp.a11yInput' => ({required Object count}) => '6-digit OTP code, ${count} digits entered',
			'auth.otp.verifying' => 'Checking…',
			'auth.otp.resendIn' => ({required Object time}) => 'Resend code in ${time}',
			'auth.otp.resend' => 'Resend code',
			'auth.otp.resending' => 'Sending…',
			'auth.otp.changePhone' => 'Change phone number',
			'auth.register.title' => 'Create account',
			'auth.register.lead' => 'This number doesn\'t have a FlyGolf account yet. Tell us your name to create one.',
			'auth.register.nameLabel' => 'Display name',
			'auth.register.namePlaceholder' => 'e.g. Nguyen Van An',
			'auth.register.nameHelper' => 'Flight members will see this name.',
			'auth.register.nameTooLong' => ({required Object max}) => 'Name can be at most ${max} characters.',
			'auth.register.termsSection' => 'Terms',
			'auth.register.agreeTerms' => 'I agree to the Terms of Use',
			'auth.register.viewTerms' => 'View terms',
			'auth.register.agreePrivacy' => 'I agree to the Privacy Policy',
			'auth.register.viewPrivacy' => 'View policy',
			'auth.register.submit' => 'Create account',
			'auth.register.submitting' => 'Creating account…',
			'auth.register.submitHint' => 'Enter your name and accept both documents to continue',
			'legal.version' => ({required Object version}) => 'Version ${version}',
			'legal.terms.title' => 'Terms of Use',
			'legal.terms.sections.0.heading' => 'Draft version',
			'legal.terms.sections.0.body' => ({required Object version}) => 'This is a draft (version ${version}) for the trial period. The official text will be published before wider release, and the app will ask you to accept it again.',
			'legal.terms.sections.1.heading' => 'What FlyGolf does',
			'legal.terms.sections.1.body' => 'FlyGolf helps golfers find courses, create or join Flights, and send tee time requests to courses. Courses confirm requests themselves; FlyGolf does not hold tee times on their behalf.',
			'legal.terms.sections.2.heading' => 'No payments in the app',
			'legal.terms.sections.2.body' => 'FlyGolf does not collect money, take deposits or issue refunds. Prices shown are for reference, with the time they were last updated; the final price is set by the course.',
			'legal.terms.sections.3.heading' => 'Conduct',
			'legal.terms.sections.3.body' => 'You are responsible for what you post. Harassment, spam or fraud can be reported and may lead to blocking and account suspension.',
			'legal.privacy.title' => 'Privacy Policy',
			'legal.privacy.sections.0.heading' => 'Draft version',
			'legal.privacy.sections.0.body' => ({required Object version}) => 'This is a draft (version ${version}) for the trial period. The official text will be published before wider release.',
			'legal.privacy.sections.1.heading' => 'What we store',
			'legal.privacy.sections.1.body' => 'Your phone number for sign-in; your name, photo, area and self-reported handicap in your profile; the Flights and course requests you create. FlyGolf does not collect identity documents.',
			'legal.privacy.sections.2.heading' => 'Your phone number',
			'legal.privacy.sections.2.body' => 'Your phone number is hidden. Only approved members of the same Flight can see it, and only if you turn on sharing in Profile.',
			'legal.privacy.sections.3.heading' => 'Deleting your account',
			'legal.privacy.sections.3.body' => 'You can request account deletion in Profile. FlyGolf processes requests within 7 days.',
			'onboarding.profile.title' => 'Complete your profile',
			'onboarding.profile.lead' => 'This helps other players get to know you before joining the same Flight.',
			'onboarding.profile.loadingAreas' => 'Loading areas…',
			'onboarding.profile.pickAvatar' => 'Choose a photo',
			'onboarding.profile.changeAvatar' => 'Change photo',
			'onboarding.profile.cropTitle' => 'Crop photo',
			'onboarding.profile.cropDone' => 'Done',
			'onboarding.profile.cropCancel' => 'Cancel',
			'onboarding.profile.avatarHint' => 'Photo is optional. JPG, PNG or WebP, up to 2 MB.',
			'onboarding.profile.areaSection' => 'Where you usually play',
			'onboarding.profile.noAreas' => 'No areas yet. You can leave this empty and choose later.',
			'onboarding.profile.handicapLabel' => 'Handicap (optional)',
			'onboarding.profile.handicapPlaceholder' => 'e.g. 18.5',
			'onboarding.profile.handicapHelper' => 'Self-reported, not an official index. From 0 to 54.',
			'onboarding.profile.submit' => 'Done',
			'onboarding.profile.submitting' => 'Saving…',
			'onboarding.profile.submitHint' => 'Choose an area to continue',
			'profile.title' => 'Profile',
			'profile.area' => ({required Object area}) => 'Area: ${area}',
			'profile.handicap' => ({required Object value}) => 'Self-reported handicap: ${value}',
			'profile.devKit' => 'Component kit (dev)',
			'profile.todo.0' => 'Edit profile',
			'profile.todo.1' => 'Share phone number',
			'profile.todo.2' => 'Blocked list',
			'profile.todo.3' => 'Request account deletion',
			'placeholder.flights.title' => 'Flights',
			'placeholder.flights.task' => 'T11 · Dec 14 (afternoon) – Dec 16 (noon)',
			'placeholder.flights.items.0' => 'List and filters (date, course, open spots)',
			'placeholder.flights.items.1' => 'Flight details',
			'placeholder.flights.items.2' => 'Create a Flight',
			'placeholder.flights.items.3' => 'Request to join, Host approves or declines, leave',
			'placeholder.trips.title' => 'My trips',
			'placeholder.trips.task' => 'T18 · Dec 21',
			'placeholder.trips.items.0' => 'Upcoming, Played, Cancelled',
			'placeholder.trips.items.1' => 'Cancel or leave a Flight',
			'placeholder.trips.items.2' => 'Confirm a time change',
			'placeholder.trips.items.3' => 'Mark as played',
			'placeholder.notifications.title' => 'Alerts',
			'placeholder.notifications.task' => 'T18 · Dec 21',
			'placeholder.notifications.items.0' => 'Inbox',
			'placeholder.notifications.items.1' => 'Register push token (needs a development build)',
			'placeholder.createFlight.title' => 'Create a Flight',
			'placeholder.createFlight.task' => 'T11 · 14/12 – 16/12',
			'placeholder.createFlight.course' => ({required Object course}) => 'Course: ${course}',
			'placeholder.createFlight.items.0' => 'Pick date and time, players, audience',
			'placeholder.createFlight.items.1' => 'Open the Flight to players',
			'validation.phone.INVALID' => 'That number doesn\'t look right. Enter a 10-digit mobile number, e.g. 0912 345 678.',
			'validation.handicap.NOT_NUMBER' => 'Handicap must be a number, e.g. 18 or 18.5.',
			'validation.handicap.PRECISION' => 'Handicap can have at most 1 decimal place.',
			'validation.handicap.RANGE' => 'Handicap must be between 0 and 54.',
			'validation.avatar.MAX_SIZE' => 'Photos can be up to 2 MB. Choose another photo or crop it smaller.',
			'validation.avatar.INVALID_TYPE' => 'Only JPG, PNG or WebP photos are accepted.',
			'errors.unknown' => 'Something went wrong. Please try again.',
			'errors.code.NETWORK' => 'Can\'t connect. Check your connection and try again.',
			'errors.code.BAD_REQUEST' => 'The request wasn\'t valid. Please try again.',
			'errors.code.UNAUTHENTICATED' => 'Your session has expired. Please sign in again.',
			'errors.code.FORBIDDEN' => 'You don\'t have permission to do this.',
			'errors.code.NOT_FOUND' => 'Not found. It may have been deleted.',
			'errors.code.VALIDATION_FAILED' => 'Some details aren\'t valid. Check the fields you entered.',
			'errors.code.OUT_OF_COURSE_LIMITS' => 'Outside the limits this course allows.',
			'errors.code.FLIGHT_FULL' => 'This Flight is full.',
			'errors.code.ALREADY_REQUESTED' => 'You\'ve already sent this request.',
			'errors.code.HOST_CANNOT_JOIN' => 'Hosts can\'t request to join their own Flight.',
			'errors.code.RECRUITMENT_CLOSED' => 'This Flight is no longer taking players.',
			'errors.code.COURSE_UNAVAILABLE' => 'This course isn\'t taking requests right now.',
			'errors.code.INVALID_STATE' => 'The status has changed. Pull to refresh and try again.',
			'errors.code.STALE_VERSION' => 'This Flight was just changed by someone else. Reload and try again.',
			'errors.code.RATE_LIMITED' => 'You\'re going too fast. Please try again later.',
			'errors.code.INTERNAL_ERROR' => 'The system is having problems. Please try again later.',
			'errors.rateLimited.otpRequest' => 'You\'ve requested too many codes. Please try again later.',
			'errors.rateLimited.otpVerify' => 'Too many wrong attempts. Please request a new code.',
			'errors.field.code.INVALID' => 'That code is incorrect.',
			'errors.field.code.EXPIRED' => 'That code has expired. Please request a new one.',
			'errors.field.phone.INVALID' => 'That number doesn\'t look right. Enter a 10-digit mobile number, e.g. 0912 345 678.',
			'errors.field.displayName.REQUIRED' => 'Enter a display name.',
			'errors.field.displayName.MAX' => 'That name is too long.',
			'errors.field.handicap.INVALID' => 'Handicap must be a number, e.g. 18 or 18.5.',
			'errors.field.handicap.PRECISION' => 'Handicap can have at most 1 decimal place.',
			'errors.field.handicap.RANGE' => 'Handicap must be between 0 and 54.',
			'errors.field.file.REQUIRED' => 'Choose a photo.',
			'errors.field.file.MAX_SIZE' => 'Photos can be up to 2 MB. Choose another photo or crop it smaller.',
			'errors.field.file.INVALID_TYPE' => 'Only JPG, PNG or WebP photos are accepted.',
			'errors.field.areaId.INVALID' => 'That area isn\'t valid. Choose an area again.',
			'errors.field.areaId.NOT_FOUND' => 'That area no longer exists. Choose another one.',
			_ => null,
		};
	}
}
