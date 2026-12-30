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
	@override late final _Translations$flights$en flights = _Translations$flights$en._(_root);
	@override late final _Translations$flight$en flight = _Translations$flight$en._(_root);
	@override late final _Translations$createFlight$en createFlight = _Translations$createFlight$en._(_root);
	@override late final _Translations$purpose$en purpose = _Translations$purpose$en._(_root);
	@override late final _Translations$tabs$en tabs = _Translations$tabs$en._(_root);
	@override late final _Translations$auth$en auth = _Translations$auth$en._(_root);
	@override late final _Translations$legal$en legal = _Translations$legal$en._(_root);
	@override late final _Translations$onboarding$en onboarding = _Translations$onboarding$en._(_root);
	@override late final _Translations$profile$en profile = _Translations$profile$en._(_root);
	@override late final _Translations$placeholder$en placeholder = _Translations$placeholder$en._(_root);
	@override late final _Translations$validation$en validation = _Translations$validation$en._(_root);
	@override late final _Translations$errors$en errors = _Translations$errors$en._(_root);
	@override late final _Translations$notifications$en notifications = _Translations$notifications$en._(_root);
	@override late final _Translations$trips$en trips = _Translations$trips$en._(_root);
	@override late final _Translations$attendance$en attendance = _Translations$attendance$en._(_root);
	@override late final _Translations$moderation$en moderation = _Translations$moderation$en._(_root);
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

// Path: flights
class _Translations$flights$en extends Translations$flights$vi {
	_Translations$flights$en._(TranslationsEn root) : this._root = root, super.internal(root);

	final TranslationsEn _root; // ignore: unused_field

	// Translations
	@override String get title => 'Flights';
	@override String get create => 'Create Flight';
	@override late final _Translations$flights$filter$en filter = _Translations$flights$filter$en._(_root);
	@override late final _Translations$flights$card$en card = _Translations$flights$card$en._(_root);
	@override String get emptyTitle => 'No matching Flights';
	@override String get emptyFiltered => 'Try removing some filters, or create your own Flight.';
	@override String get emptyAll => 'No Flights are recruiting yet. Create the first one and invite others to play.';
	@override String get clearFilters => 'Clear filters';
	@override String get loadMoreError => 'Could not load more.';
	@override late final _Translations$flights$atCourse$en atCourse = _Translations$flights$atCourse$en._(_root);
}

// Path: flight
class _Translations$flight$en extends Translations$flight$vi {
	_Translations$flight$en._(TranslationsEn root) : this._root = root, super.internal(root);

	final TranslationsEn _root; // ignore: unused_field

	// Translations
	@override String get title => 'Flight details';
	@override String get notFoundTitle => 'Flight not found';
	@override String get notFound => 'This Flight is gone or you cannot view it.';
	@override String get teeTimeEstimated => 'Planned time; not confirmed by the course';
	@override String get teeTimeConfirmed => 'Time confirmed by the course';
	@override late final _Translations$flight$info$en info = _Translations$flight$info$en._(_root);
	@override late final _Translations$flight$banner$en banner = _Translations$flight$banner$en._(_root);
	@override late final _Translations$flight$requests$en requests = _Translations$flight$requests$en._(_root);
	@override late final _Translations$flight$members$en members = _Translations$flight$members$en._(_root);
	@override late final _Translations$flight$action$en action = _Translations$flight$action$en._(_root);
	@override late final _Translations$flight$join$en join = _Translations$flight$join$en._(_root);
	@override late final _Translations$flight$cancelRequest$en cancelRequest = _Translations$flight$cancelRequest$en._(_root);
	@override late final _Translations$flight$withdraw$en withdraw = _Translations$flight$withdraw$en._(_root);
	@override late final _Translations$flight$close$en close = _Translations$flight$close$en._(_root);
	@override late final _Translations$flight$reopen$en reopen = _Translations$flight$reopen$en._(_root);
	@override late final _Translations$flight$cancel$en cancel = _Translations$flight$cancel$en._(_root);
	@override late final _Translations$flight$courseRequest$en courseRequest = _Translations$flight$courseRequest$en._(_root);
}

// Path: createFlight
class _Translations$createFlight$en extends Translations$createFlight$vi {
	_Translations$createFlight$en._(TranslationsEn root) : this._root = root, super.internal(root);

	final TranslationsEn _root; // ignore: unused_field

	// Translations
	@override String get title => 'Create Flight';
	@override String get editTitle => 'Edit Flight';
	@override String get course => 'Course';
	@override String get pickCourse => 'Pick a course';
	@override String get courseClosed => 'This course is temporarily closed, so no Flight can be created.';
	@override String get date => 'Play date';
	@override String get time => 'Planned time';
	@override String intake({required Object windows}) => 'Course takes requests ${windows}';
	@override String get noIntake => 'The course has not published request hours for this day.';
	@override String get audience => 'Audience';
	@override String get capacity => 'Slots (including you)';
	@override String get minPlayers => 'Minimum to play';
	@override String get companions => 'People coming with you';
	@override String get companionsHint => 'People you already invited; they do not need to ask to join.';
	@override String courseLimits({required Object min, required Object max}) => 'The course allows ${min}–${max} players';
	@override String decrease({required Object label}) => 'Decrease ${label}';
	@override String increase({required Object label}) => 'Increase ${label}';
	@override String get deadline => 'Recruiting until';
	@override String get deadlineHint => 'After this time the Flight takes no more players.';
	@override String get purpose => 'Purpose';
	@override String get description => 'Description (optional)';
	@override String get descriptionHint => 'For example: casual round, walking, no betting';
	@override String get courseInfo => 'Course information';
	@override String get conditions => 'Conditions';
	@override String get cancelPolicy => 'Cancellation policy';
	@override String get submit => 'Create Flight';
	@override String get save => 'Save changes';
	@override String get created => 'Flight created.';
	@override String get saved => 'Changes saved.';
	@override String get noChanges => 'Nothing has changed.';
	@override String scheduleNote({required Object minutes}) => 'Changing the course or the day, or moving the time by more than ${minutes} minutes, changes the schedule: members are told the new one.';
	@override late final _Translations$createFlight$scheduleChange$en scheduleChange = _Translations$createFlight$scheduleChange$en._(_root);
	@override String get staleReloaded => 'Someone else just edited this Flight. It has been reloaded; check it and save again.';
	@override late final _Translations$createFlight$error$en error = _Translations$createFlight$error$en._(_root);
}

// Path: purpose
class _Translations$purpose$en extends Translations$purpose$vi {
	_Translations$purpose$en._(TranslationsEn root) : this._root = root, super.internal(root);

	final TranslationsEn _root; // ignore: unused_field

	// Translations
	@override String get social => 'Social';
	@override String get practice => 'Practice';
	@override String get competitive => 'Competitive';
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
	@override String badge({required Object count}) => '${count} new';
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
	@override String get privacy => 'Privacy';
	@override String get sharePhone => 'Share my phone number';
	@override String get sharePhoneHint => 'Members of the same Flight can see your number to get in touch. People outside the Flight cannot.';
	@override String get blocked => 'Blocked people';
}

// Path: placeholder
class _Translations$placeholder$en extends Translations$placeholder$vi {
	_Translations$placeholder$en._(TranslationsEn root) : this._root = root, super.internal(root);

	final TranslationsEn _root; // ignore: unused_field

	// Translations
	@override late final _Translations$placeholder$trips$en trips = _Translations$placeholder$trips$en._(_root);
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

// Path: notifications
class _Translations$notifications$en extends Translations$notifications$vi {
	_Translations$notifications$en._(TranslationsEn root) : this._root = root, super.internal(root);

	final TranslationsEn _root; // ignore: unused_field

	// Translations
	@override String get title => 'Notifications';
	@override String get readAll => 'Mark all read';
	@override String get unread => 'Unread';
	@override String get emptyTitle => 'No notifications yet';
	@override String get empty => 'When a Host accepts you, a course confirms or a Flight is rescheduled, you will see it here.';
	@override String get loadMoreError => 'Could not load more notifications.';
	@override String reason({required Object reason}) => 'Reason: ${reason}';
	@override String proposed({required Object time}) => 'Course\'s proposed time: ${time}';
	@override String get typeUnknown => 'There is an update on your Flight';
	@override late final _Translations$notifications$type$en type = _Translations$notifications$type$en._(_root);
}

// Path: trips
class _Translations$trips$en extends Translations$trips$vi {
	_Translations$trips$en._(TranslationsEn root) : this._root = root, super.internal(root);

	final TranslationsEn _root; // ignore: unused_field

	// Translations
	@override String get title => 'My trips';
	@override String get tabsLabel => 'Trip group';
	@override late final _Translations$trips$tab$en tab = _Translations$trips$tab$en._(_root);
	@override String get needsYou => 'Needs you';
	@override String get others => 'Other trips';
	@override late final _Translations$trips$role$en role = _Translations$trips$role$en._(_root);
	@override late final _Translations$trips$action$en action = _Translations$trips$action$en._(_root);
	@override String people({required Object accepted, required Object capacity}) => '${accepted}/${capacity} players';
	@override String get notRecorded => 'Attendance not recorded yet';
	@override String get youAttended => 'You: Played';
	@override String get youNoShow => 'You: No-show';
	@override String recordedBy({required Object name, required Object time}) => 'Recorded by ${name} at ${time}';
	@override String get flightCancelled => 'Flight cancelled';
	@override String reason({required Object reason}) => 'Reason: ${reason}';
	@override String get withdrawn => 'You left the Flight';
	@override String get declined => 'Not accepted';
	@override String get expired => 'Expired: the Host did not answer before the tee time';
	@override late final _Translations$trips$empty$en empty = _Translations$trips$empty$en._(_root);
	@override String get loadMoreError => 'Could not load more trips.';
}

// Path: attendance
class _Translations$attendance$en extends Translations$attendance$vi {
	_Translations$attendance$en._(TranslationsEn root) : this._root = root, super.internal(root);

	final TranslationsEn _root; // ignore: unused_field

	// Translations
	@override String get title => 'Record who played';
	@override String get hint => 'Choose Played or No-show for each person, including you.';
	@override String get editHint => 'You can edit this record for 7 days after it was first saved.';
	@override String get attended => 'Played';
	@override String get noShow => 'No-show';
	@override String choiceFor({required Object name}) => '${name}: played or no-show';
	@override String get save => 'Save record';
	@override String get saving => 'Saving…';
	@override String get saved => 'Saved who played.';
	@override String get membersChanged => 'The member list just changed. Please choose again.';
	@override String get notAllowed => 'The tee time has not passed yet, or the 7 days to edit are over.';
}

// Path: moderation
class _Translations$moderation$en extends Translations$moderation$vi {
	_Translations$moderation$en._(TranslationsEn root) : this._root = root, super.internal(root);

	final TranslationsEn _root; // ignore: unused_field

	// Translations
	@override String memberActions({required Object name}) => 'Options for ${name}';
	@override String get reportUser => 'Report this person';
	@override String get blockUser => 'Block this person';
	@override String reportUserTitle({required Object name}) => 'Report ${name}';
	@override String get reportFlight => 'Report Flight';
	@override String get reportBody => 'Pick a reason or describe briefly. The FlyGolf team will review it; the person reported does not learn who reported them.';
	@override late final _Translations$moderation$reasons$en reasons = _Translations$moderation$reasons$en._(_root);
	@override String get detailLabel => 'More detail (optional)';
	@override String get detailHint => 'What happened?';
	@override String get reasonRequired => 'Pick a reason or write a description.';
	@override String get send => 'Send report';
	@override String get reported => 'Report sent. Thank you.';
	@override String blockTitle({required Object name}) => 'Block ${name}?';
	@override String get blockBody => 'You will not see each other\'s Flights or be able to join them. You can unblock in Profile.';
	@override String get blockConfirm => 'Block';
	@override String blocked({required Object name}) => 'Blocked ${name}.';
	@override String get blockedTitle => 'Blocked people';
	@override String get blockedLead => 'These people cannot see your Flights and you cannot see theirs.';
	@override String get blockedEmptyTitle => 'You have not blocked anyone';
	@override String get blockedEmpty => 'When you block someone from a Flight, they appear here.';
	@override String blockedAt({required Object time}) => 'Blocked at ${time}';
	@override String get unblock => 'Unblock';
	@override String unblockTitle({required Object name}) => 'Unblock ${name}?';
	@override String get unblockBody => 'You will see each other\'s Flights again.';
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

// Path: flights.filter
class _Translations$flights$filter$en extends Translations$flights$filter$vi {
	_Translations$flights$filter$en._(TranslationsEn root) : this._root = root, super.internal(root);

	final TranslationsEn _root; // ignore: unused_field

	// Translations
	@override String get date => 'Date';
	@override String get course => 'Course';
	@override String get openOnly => 'Open slots';
	@override String get anyDate => 'Any date';
	@override String get today => 'Today';
	@override String get tomorrow => 'Tomorrow';
	@override String get pickDate => 'Pick a date…';
	@override String get anyCourse => 'Any course';
	@override String get searchCourse => 'Search courses by name';
	@override String get reset => 'Reset';
	@override String get title => 'Filter Flights';
	@override String get dateTitle => 'Pick a play date';
	@override String get courseTitle => 'Pick a course';
	@override String get noCourse => 'No course found';
}

// Path: flights.card
class _Translations$flights$card$en extends Translations$flights$card$vi {
	_Translations$flights$card$en._(TranslationsEn root) : this._root = root, super.internal(root);

	final TranslationsEn _root; // ignore: unused_field

	// Translations
	@override String slots({required Object open, required Object accepted, required Object capacity}) => '${open} open · ${accepted}/${capacity}';
	@override String full({required Object accepted, required Object capacity}) => 'Full · ${accepted}/${capacity}';
	@override String host({required Object name}) => 'Host ${name}';
	@override String deadline({required Object time}) => 'Recruiting until ${time}';
	@override String minPlayers({required Object min}) => 'Minimum ${min}';
	@override String get belowMinimum => 'Below minimum';
	@override String get youHost => 'You are the Host';
	@override String get youMember => 'You have joined';
	@override String get youRequested => 'You asked to join';
}

// Path: flights.atCourse
class _Translations$flights$atCourse$en extends Translations$flights$atCourse$vi {
	_Translations$flights$atCourse$en._(TranslationsEn root) : this._root = root, super.internal(root);

	final TranslationsEn _root; // ignore: unused_field

	// Translations
	@override String get title => 'Flights recruiting at this course';
	@override String seeAll({required Object count}) => 'See all (${count})';
	@override String get empty => 'No Flights are recruiting at this course yet.';
	@override String get error => 'Could not load Flights at this course.';
}

// Path: flight.info
class _Translations$flight$info$en extends Translations$flight$info$vi {
	_Translations$flight$info$en._(TranslationsEn root) : this._root = root, super.internal(root);

	final TranslationsEn _root; // ignore: unused_field

	// Translations
	@override String get audience => 'Audience';
	@override String get players => 'Players';
	@override String playersValue({required Object accepted, required Object capacity, required Object min}) => '${accepted}/${capacity} · minimum ${min}';
	@override String companions({required Object count}) => 'Host brings ${count} people';
	@override String get deadline => 'Recruiting until';
	@override String get purpose => 'Purpose';
	@override String get description => 'Description';
	@override String get belowMinimum => 'This Flight is below the minimum number of players. If it is still short at the deadline, the Host may cancel it.';
	@override String openCourse({required Object name}) => 'Open course details for ${name}';
}

// Path: flight.banner
class _Translations$flight$banner$en extends Translations$flight$banner$vi {
	_Translations$flight$banner$en._(TranslationsEn root) : this._root = root, super.internal(root);

	final TranslationsEn _root; // ignore: unused_field

	// Translations
	@override String get requested => 'You sent a request. Waiting for the Host.';
	@override String get member => 'You are in this Flight.';
	@override String get full => 'This Flight is full.';
	@override String get closed => 'The Host stopped taking players.';
	@override String cancelled({required Object time}) => 'Flight cancelled at ${time}.';
	@override String cancelReason({required Object reason}) => 'Reason: ${reason}';
	@override String get completed => 'This Flight has been played.';
	@override String attendanceRecorded({required Object name, required Object time}) => 'Recorded by Host ${name} at ${time}.';
	@override String get attendanceDue => 'The tee time has passed. The Host needs to record who played.';
}

// Path: flight.requests
class _Translations$flight$requests$en extends Translations$flight$requests$vi {
	_Translations$flight$requests$en._(TranslationsEn root) : this._root = root, super.internal(root);

	final TranslationsEn _root; // ignore: unused_field

	// Translations
	@override String title({required Object count}) => 'Join requests (${count})';
	@override String get noHandicap => 'No handicap given';
	@override String handicap({required Object value}) => 'Handicap ${value}';
	@override String sentAt({required Object time}) => 'Sent at ${time}';
	@override String get accept => 'Accept';
	@override String get decline => 'Decline';
	@override String accepted({required Object name}) => 'Accepted ${name}.';
	@override String declined({required Object name}) => 'Declined ${name}.';
}

// Path: flight.members
class _Translations$flight$members$en extends Translations$flight$members$vi {
	_Translations$flight$members$en._(TranslationsEn root) : this._root = root, super.internal(root);

	final TranslationsEn _root; // ignore: unused_field

	// Translations
	@override String title({required Object accepted, required Object capacity}) => 'Members (${accepted}/${capacity})';
	@override String get host => 'Host';
	@override String get you => 'You';
	@override String call({required Object phone}) => 'Call ${phone}';
	@override String get callError => 'Could not open the phone app.';
	@override late final _Translations$flight$members$hidden$en hidden = _Translations$flight$members$hidden$en._(_root);
	@override String get attended => 'Played';
	@override String get noShow => 'No-show';
}

// Path: flight.action
class _Translations$flight$action$en extends Translations$flight$action$vi {
	_Translations$flight$action$en._(TranslationsEn root) : this._root = root, super.internal(root);

	final TranslationsEn _root; // ignore: unused_field

	// Translations
	@override String get requestJoin => 'Ask to join';
	@override String get cancelRequest => 'Cancel request';
	@override String get withdraw => 'Leave Flight';
	@override String get menu => 'Host options';
	@override String get edit => 'Edit Flight';
	@override String get close => 'Close recruiting';
	@override String get reopen => 'Reopen recruiting';
	@override String get cancel => 'Cancel Flight';
	@override String get keep => 'No';
	@override String get recordAttendance => 'Record who played';
	@override String get editAttendance => 'Edit who played';
}

// Path: flight.join
class _Translations$flight$join$en extends Translations$flight$join$vi {
	_Translations$flight$join$en._(TranslationsEn root) : this._root = root, super.internal(root);

	final TranslationsEn _root; // ignore: unused_field

	// Translations
	@override String get title => 'Ask to join';
	@override String get messageLabel => 'Message to the Host (optional)';
	@override String get messageHint => 'For example: I play around 18 handicap';
	@override String get send => 'Send request';
	@override String get sent => 'Request sent. Waiting for the Host.';
}

// Path: flight.cancelRequest
class _Translations$flight$cancelRequest$en extends Translations$flight$cancelRequest$vi {
	_Translations$flight$cancelRequest$en._(TranslationsEn root) : this._root = root, super.internal(root);

	final TranslationsEn _root; // ignore: unused_field

	// Translations
	@override String get done => 'Request cancelled.';
}

// Path: flight.withdraw
class _Translations$flight$withdraw$en extends Translations$flight$withdraw$vi {
	_Translations$flight$withdraw$en._(TranslationsEn root) : this._root = root, super.internal(root);

	final TranslationsEn _root; // ignore: unused_field

	// Translations
	@override String get title => 'Leave this Flight?';
	@override String get body => 'Your slot opens up for others. The Host will be told.';
	@override String policy({required Object policy}) => 'Course cancellation policy: ${policy}';
	@override String get confirm => 'Leave Flight';
	@override String get done => 'You left the Flight.';
	@override String get reasonLabel => 'Reason (optional)';
	@override String get reasonHint => 'For example: something came up';
}

// Path: flight.close
class _Translations$flight$close$en extends Translations$flight$close$vi {
	_Translations$flight$close$en._(TranslationsEn root) : this._root = root, super.internal(root);

	final TranslationsEn _root; // ignore: unused_field

	// Translations
	@override String get title => 'Close recruiting?';
	@override String get body => 'The Flight will take no more players and pending requests will be declined. This cannot be reopened.';
	@override String get confirm => 'Close recruiting';
	@override String get done => 'Recruiting closed.';
}

// Path: flight.reopen
class _Translations$flight$reopen$en extends Translations$flight$reopen$vi {
	_Translations$flight$reopen$en._(TranslationsEn root) : this._root = root, super.internal(root);

	final TranslationsEn _root; // ignore: unused_field

	// Translations
	@override String get title => 'Reopen recruiting?';
	@override String get body => 'The course confirmation will be dropped and the Flight goes back to Recruiting. You will need to send the course a new request.';
	@override String get confirm => 'Reopen recruiting';
	@override String get done => 'Recruiting reopened.';
}

// Path: flight.cancel
class _Translations$flight$cancel$en extends Translations$flight$cancel$vi {
	_Translations$flight$cancel$en._(TranslationsEn root) : this._root = root, super.internal(root);

	final TranslationsEn _root; // ignore: unused_field

	// Translations
	@override String get title => 'Cancel this Flight?';
	@override String get body => 'All members will be told. This cannot be undone.';
	@override String get reasonLabel => 'Reason';
	@override String get reasonHint => 'For example: heavy rain';
	@override String get confirm => 'Cancel Flight';
	@override String get done => 'Flight cancelled.';
	@override String get reasonRequired => 'Enter a reason.';
}

// Path: flight.courseRequest
class _Translations$flight$courseRequest$en extends Translations$flight$courseRequest$vi {
	_Translations$flight$courseRequest$en._(TranslationsEn root) : this._root = root, super.internal(root);

	final TranslationsEn _root; // ignore: unused_field

	// Translations
	@override String get title => 'Course request';
	@override String get none => 'No course request sent';
	@override String get noneHint => 'You can send it before the Flight is full. The course confirms within its booking hours.';
	@override String get send => 'Send course request';
	@override String get resend => 'Send again';
	@override String wantedTime({required Object time}) => 'Wanted time: ${time}';
	@override String get pendingHint => 'The course will confirm, decline or propose another time.';
	@override String confirmedAt({required Object time}) => 'Course confirmed at ${time}';
	@override String get confirmed => 'Course confirmed';
	@override String get viaAdmin => 'FlyGolf confirmed on the course\'s behalf';
	@override String get rejected => 'The course declined the request.';
	@override String get rejectedHint => 'You can send it again or contact the course.';
	@override String proposed({required Object proposed, required Object requested}) => 'The course proposes ${proposed} instead of ${requested}';
	@override String partnerNote({required Object note}) => '“${note}”';
	@override String respondedAt({required Object time}) => 'Replied at ${time}';
	@override String get waitingHost => 'Waiting for the Host to answer the new time.';
	@override String get acceptProposal => 'Take new time';
	@override String get declineProposal => 'Decline';
	@override String get cancelled => 'Request cancelled';
	@override String get invalidState => 'The course request just changed. The latest details are loaded.';
	@override late final _Translations$flight$courseRequest$accept$en accept = _Translations$flight$courseRequest$accept$en._(_root);
	@override late final _Translations$flight$courseRequest$decline$en decline = _Translations$flight$courseRequest$decline$en._(_root);
	@override late final _Translations$flight$courseRequest$sheet$en sheet = _Translations$flight$courseRequest$sheet$en._(_root);
}

// Path: createFlight.scheduleChange
class _Translations$createFlight$scheduleChange$en extends Translations$createFlight$scheduleChange$vi {
	_Translations$createFlight$scheduleChange$en._(TranslationsEn root) : this._root = root, super.internal(root);

	final TranslationsEn _root; // ignore: unused_field

	// Translations
	@override String get title => 'Change the schedule?';
	@override String body({required Object what}) => 'You are changing the ${what}. Members already in the Flight will be notified of the new schedule.';
	@override String get courseRequest => 'The current course request will be cancelled. After saving, send a new request for the new schedule.';
	@override String get course => 'course';
	@override String get day => 'day';
	@override String get time => 'time';
	@override String get confirm => 'Change and save';
	@override String get review => 'Review';
}

// Path: createFlight.error
class _Translations$createFlight$error$en extends Translations$createFlight$error$vi {
	_Translations$createFlight$error$en._(TranslationsEn root) : this._root = root, super.internal(root);

	final TranslationsEn _root; // ignore: unused_field

	// Translations
	@override String tooSoon({required Object hours}) => 'The play time must be at least ${hours} hours from now.';
	@override String get deadlineAfterTee => 'The deadline must be before the play time.';
	@override String get deadlinePast => 'The deadline must be in the future.';
	@override String get minAboveCapacity => 'The minimum cannot be more than the slots.';
	@override String capacityBelowMembers({required Object count}) => 'Slots cannot be fewer than the ${count} people already in.';
	@override String get pickCourse => 'Pick a course.';
	@override String get pickPurpose => 'Pick a purpose.';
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
	@override late final _Translations$errors$field$teeTime$en teeTime = _Translations$errors$field$teeTime$en._(_root);
	@override late final _Translations$errors$field$recruitDeadline$en recruitDeadline = _Translations$errors$field$recruitDeadline$en._(_root);
	@override late final _Translations$errors$field$capacity$en capacity = _Translations$errors$field$capacity$en._(_root);
	@override late final _Translations$errors$field$minPlayers$en minPlayers = _Translations$errors$field$minPlayers$en._(_root);
	@override late final _Translations$errors$field$companionsCount$en companionsCount = _Translations$errors$field$companionsCount$en._(_root);
	@override late final _Translations$errors$field$purpose$en purpose = _Translations$errors$field$purpose$en._(_root);
	@override late final _Translations$errors$field$description$en description = _Translations$errors$field$description$en._(_root);
	@override late final _Translations$errors$field$message$en message = _Translations$errors$field$message$en._(_root);
	@override late final _Translations$errors$field$reason$en reason = _Translations$errors$field$reason$en._(_root);
}

// Path: notifications.type
class _Translations$notifications$type$en extends Translations$notifications$type$vi {
	_Translations$notifications$type$en._(TranslationsEn root) : this._root = root, super.internal(root);

	final TranslationsEn _root; // ignore: unused_field

	// Translations
	@override String get member_requested => 'Someone asked to join your Flight';
	@override String get member_accepted => 'The Host accepted you into the Flight';
	@override String get member_declined => 'The Host did not accept your join request';
	@override String get member_declined_expired => 'Your join request expired because recruiting ended';
	@override String get member_withdrawn => 'A member left your Flight';
	@override String get flight_cancelled => 'The Flight was cancelled';
	@override String get flight_schedule_changed => 'The Host changed the Flight schedule';
	@override String get flight_reminder_24h => 'Your Flight is within the next 24 hours';
	@override String get recruitment_expired => 'Recruiting for your Flight has ended';
	@override String get course_request_new => 'New course request';
	@override String get course_request_confirmed => 'The course confirmed the Flight';
	@override String get course_request_rejected => 'The course declined the request';
	@override String get course_request_proposed_time => 'The course proposed another time';
	@override String get course_request_proposal_accepted => 'The Host took the course\'s proposed time';
	@override String get course_request_revoked => 'The course withdrew its confirmation';
	@override String get course_request_cancelled_by_host => 'The Host cancelled the course request';
}

// Path: trips.tab
class _Translations$trips$tab$en extends Translations$trips$tab$vi {
	_Translations$trips$tab$en._(TranslationsEn root) : this._root = root, super.internal(root);

	final TranslationsEn _root; // ignore: unused_field

	// Translations
	@override String get upcoming => 'Upcoming';
	@override String get played => 'Played';
	@override String get cancelled => 'Cancelled';
}

// Path: trips.role
class _Translations$trips$role$en extends Translations$trips$role$vi {
	_Translations$trips$role$en._(TranslationsEn root) : this._root = root, super.internal(root);

	final TranslationsEn _root; // ignore: unused_field

	// Translations
	@override String get host => 'You are the Host';
	@override String get member => 'You joined';
	@override String get requested => 'Waiting for the Host';
}

// Path: trips.action
class _Translations$trips$action$en extends Translations$trips$action$vi {
	_Translations$trips$action$en._(TranslationsEn root) : this._root = root, super.internal(root);

	final TranslationsEn _root; // ignore: unused_field

	// Translations
	@override String get course_change_proposed => 'The course proposed another time: accept or decline';
	@override String get reconfirm_change => 'The Host changed the schedule: confirm you are still in';
	@override String get record_attendance => 'Record who played';
}

// Path: trips.empty
class _Translations$trips$empty$en extends Translations$trips$empty$vi {
	_Translations$trips$empty$en._(TranslationsEn root) : this._root = root, super.internal(root);

	final TranslationsEn _root; // ignore: unused_field

	// Translations
	@override String get upcomingTitle => 'No upcoming trips';
	@override String get upcoming => 'Find a Flight that fits your schedule, or create one.';
	@override String get find => 'Find a Flight';
	@override String get playedTitle => 'No played trips yet';
	@override String get played => 'Trips past their tee time show up here.';
	@override String get cancelledTitle => 'No cancelled trips';
	@override String get cancelled => 'Flights that were cancelled, that you left or were not accepted to show up here.';
}

// Path: moderation.reasons
class _Translations$moderation$reasons$en extends Translations$moderation$reasons$vi {
	_Translations$moderation$reasons$en._(TranslationsEn root) : this._root = root, super.internal(root);

	final TranslationsEn _root; // ignore: unused_field

	// Translations
	@override String get spam => 'Spam or ads';
	@override String get abuse => 'Inappropriate language';
	@override String get noShow => 'Did not show up';
	@override String get fake => 'Fake information';
	@override String get other => 'Other reason';
}

// Path: course.detail.audience
class _Translations$course$detail$audience$en extends Translations$course$detail$audience$vi {
	_Translations$course$detail$audience$en._(TranslationsEn root) : this._root = root, super.internal(root);

	final TranslationsEn _root; // ignore: unused_field

	// Translations
	@override String get single_join => 'Join a flight';
	@override String get full_group => 'Full group';
}

// Path: flight.members.hidden
class _Translations$flight$members$hidden$en extends Translations$flight$members$hidden$vi {
	_Translations$flight$members$hidden$en._(TranslationsEn root) : this._root = root, super.internal(root);

	final TranslationsEn _root; // ignore: unused_field

	// Translations
	@override String get not_member => 'Phone numbers are shown only to Flight members.';
	@override String get not_consented => 'This person has not agreed to share their phone number.';
}

// Path: flight.courseRequest.accept
class _Translations$flight$courseRequest$accept$en extends Translations$flight$courseRequest$accept$vi {
	_Translations$flight$courseRequest$accept$en._(TranslationsEn root) : this._root = root, super.internal(root);

	final TranslationsEn _root; // ignore: unused_field

	// Translations
	@override String get title => 'Take the new time?';
	@override String body({required Object time}) => 'The Flight time will change to ${time}. Flight members will be told.';
	@override String get confirm => 'Take new time';
	@override String get done => 'New time taken. Members will be told.';
}

// Path: flight.courseRequest.decline
class _Translations$flight$courseRequest$decline$en extends Translations$flight$courseRequest$decline$vi {
	_Translations$flight$courseRequest$decline$en._(TranslationsEn root) : this._root = root, super.internal(root);

	final TranslationsEn _root; // ignore: unused_field

	// Translations
	@override String get title => 'Decline the new time?';
	@override String get body => 'The request will be cancelled. You can send a new one.';
	@override String get confirm => 'Decline new time';
	@override String get done => 'New time declined. The course request is cancelled.';
}

// Path: flight.courseRequest.sheet
class _Translations$flight$courseRequest$sheet$en extends Translations$flight$courseRequest$sheet$vi {
	_Translations$flight$courseRequest$sheet$en._(TranslationsEn root) : this._root = root, super.internal(root);

	final TranslationsEn _root; // ignore: unused_field

	// Translations
	@override String title({required Object course}) => 'Send a request to ${course}';
	@override String get wantedTime => 'Wanted time';
	@override String get players => 'Expected players';
	@override String playersValue({required Object capacity, required Object accepted}) => '${capacity} (${accepted} so far)';
	@override String get noteLabel => 'Note for the course (optional)';
	@override String get noteHint => 'For example: need a golf cart';
	@override String noteCount({required Object count, required Object max}) => '${count}/${max} characters';
	@override String noteTooLong({required Object max, required Object count}) => 'The note can have at most ${max} characters (now ${count}).';
	@override String get consent => 'Let the course see my phone number to contact me about this request';
	@override String get consentRequired => 'Please agree so the course can contact you to confirm.';
	@override String get info => 'This is a request, not a booking. The course will confirm, decline or propose another time.';
	@override String get submit => 'Send request';
	@override String get sending => 'Sending…';
	@override String get done => 'Request sent to the course.';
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

// Path: errors.field.teeTime
class _Translations$errors$field$teeTime$en extends Translations$errors$field$teeTime$vi {
	_Translations$errors$field$teeTime$en._(TranslationsEn root) : this._root = root, super.internal(root);

	final TranslationsEn _root; // ignore: unused_field

	// Translations
	@override String get INVALID => 'The play time is not valid.';
	@override String get TOO_SOON => 'The play time is too soon. Pick a later time.';
}

// Path: errors.field.recruitDeadline
class _Translations$errors$field$recruitDeadline$en extends Translations$errors$field$recruitDeadline$vi {
	_Translations$errors$field$recruitDeadline$en._(TranslationsEn root) : this._root = root, super.internal(root);

	final TranslationsEn _root; // ignore: unused_field

	// Translations
	@override String get INVALID => 'The deadline must be before the play time.';
	@override String get TOO_SOON => 'The deadline must be in the future.';
}

// Path: errors.field.capacity
class _Translations$errors$field$capacity$en extends Translations$errors$field$capacity$vi {
	_Translations$errors$field$capacity$en._(TranslationsEn root) : this._root = root, super.internal(root);

	final TranslationsEn _root; // ignore: unused_field

	// Translations
	@override String get MIN => 'Slots cannot be fewer than the people already in.';
}

// Path: errors.field.minPlayers
class _Translations$errors$field$minPlayers$en extends Translations$errors$field$minPlayers$vi {
	_Translations$errors$field$minPlayers$en._(TranslationsEn root) : this._root = root, super.internal(root);

	final TranslationsEn _root; // ignore: unused_field

	// Translations
	@override String get INVALID => 'The minimum must be at least 2 and not more than the slots.';
	@override String get MIN => 'The minimum is below what the course allows.';
	@override String get MAX => 'The minimum is more than the slots.';
}

// Path: errors.field.companionsCount
class _Translations$errors$field$companionsCount$en extends Translations$errors$field$companionsCount$vi {
	_Translations$errors$field$companionsCount$en._(TranslationsEn root) : this._root = root, super.internal(root);

	final TranslationsEn _root; // ignore: unused_field

	// Translations
	@override String get INVALID => 'People coming with you must be fewer than the slots.';
}

// Path: errors.field.purpose
class _Translations$errors$field$purpose$en extends Translations$errors$field$purpose$vi {
	_Translations$errors$field$purpose$en._(TranslationsEn root) : this._root = root, super.internal(root);

	final TranslationsEn _root; // ignore: unused_field

	// Translations
	@override String get INVALID => 'This purpose is not valid. Pick again.';
	@override String get REQUIRED => 'Pick a purpose.';
}

// Path: errors.field.description
class _Translations$errors$field$description$en extends Translations$errors$field$description$vi {
	_Translations$errors$field$description$en._(TranslationsEn root) : this._root = root, super.internal(root);

	final TranslationsEn _root; // ignore: unused_field

	// Translations
	@override String get MAX => 'Description can be at most 500 characters.';
}

// Path: errors.field.message
class _Translations$errors$field$message$en extends Translations$errors$field$message$vi {
	_Translations$errors$field$message$en._(TranslationsEn root) : this._root = root, super.internal(root);

	final TranslationsEn _root; // ignore: unused_field

	// Translations
	@override String get MAX => 'Message can be at most 300 characters.';
}

// Path: errors.field.reason
class _Translations$errors$field$reason$en extends Translations$errors$field$reason$vi {
	_Translations$errors$field$reason$en._(TranslationsEn root) : this._root = root, super.internal(root);

	final TranslationsEn _root; // ignore: unused_field

	// Translations
	@override String get REQUIRED => 'Enter a reason.';
	@override String get MAX => 'Reason can be at most 300 characters.';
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
			'flights.title' => 'Flights',
			'flights.create' => 'Create Flight',
			'flights.filter.date' => 'Date',
			'flights.filter.course' => 'Course',
			'flights.filter.openOnly' => 'Open slots',
			'flights.filter.anyDate' => 'Any date',
			'flights.filter.today' => 'Today',
			'flights.filter.tomorrow' => 'Tomorrow',
			'flights.filter.pickDate' => 'Pick a date…',
			'flights.filter.anyCourse' => 'Any course',
			'flights.filter.searchCourse' => 'Search courses by name',
			'flights.filter.reset' => 'Reset',
			'flights.filter.title' => 'Filter Flights',
			'flights.filter.dateTitle' => 'Pick a play date',
			'flights.filter.courseTitle' => 'Pick a course',
			'flights.filter.noCourse' => 'No course found',
			'flights.card.slots' => ({required Object open, required Object accepted, required Object capacity}) => '${open} open · ${accepted}/${capacity}',
			'flights.card.full' => ({required Object accepted, required Object capacity}) => 'Full · ${accepted}/${capacity}',
			'flights.card.host' => ({required Object name}) => 'Host ${name}',
			'flights.card.deadline' => ({required Object time}) => 'Recruiting until ${time}',
			'flights.card.minPlayers' => ({required Object min}) => 'Minimum ${min}',
			'flights.card.belowMinimum' => 'Below minimum',
			'flights.card.youHost' => 'You are the Host',
			'flights.card.youMember' => 'You have joined',
			'flights.card.youRequested' => 'You asked to join',
			'flights.emptyTitle' => 'No matching Flights',
			'flights.emptyFiltered' => 'Try removing some filters, or create your own Flight.',
			'flights.emptyAll' => 'No Flights are recruiting yet. Create the first one and invite others to play.',
			'flights.clearFilters' => 'Clear filters',
			'flights.loadMoreError' => 'Could not load more.',
			'flights.atCourse.title' => 'Flights recruiting at this course',
			'flights.atCourse.seeAll' => ({required Object count}) => 'See all (${count})',
			'flights.atCourse.empty' => 'No Flights are recruiting at this course yet.',
			'flights.atCourse.error' => 'Could not load Flights at this course.',
			'flight.title' => 'Flight details',
			'flight.notFoundTitle' => 'Flight not found',
			'flight.notFound' => 'This Flight is gone or you cannot view it.',
			'flight.teeTimeEstimated' => 'Planned time; not confirmed by the course',
			'flight.teeTimeConfirmed' => 'Time confirmed by the course',
			'flight.info.audience' => 'Audience',
			'flight.info.players' => 'Players',
			'flight.info.playersValue' => ({required Object accepted, required Object capacity, required Object min}) => '${accepted}/${capacity} · minimum ${min}',
			'flight.info.companions' => ({required Object count}) => 'Host brings ${count} people',
			'flight.info.deadline' => 'Recruiting until',
			'flight.info.purpose' => 'Purpose',
			'flight.info.description' => 'Description',
			'flight.info.belowMinimum' => 'This Flight is below the minimum number of players. If it is still short at the deadline, the Host may cancel it.',
			'flight.info.openCourse' => ({required Object name}) => 'Open course details for ${name}',
			'flight.banner.requested' => 'You sent a request. Waiting for the Host.',
			'flight.banner.member' => 'You are in this Flight.',
			'flight.banner.full' => 'This Flight is full.',
			'flight.banner.closed' => 'The Host stopped taking players.',
			'flight.banner.cancelled' => ({required Object time}) => 'Flight cancelled at ${time}.',
			'flight.banner.cancelReason' => ({required Object reason}) => 'Reason: ${reason}',
			'flight.banner.completed' => 'This Flight has been played.',
			'flight.banner.attendanceRecorded' => ({required Object name, required Object time}) => 'Recorded by Host ${name} at ${time}.',
			'flight.banner.attendanceDue' => 'The tee time has passed. The Host needs to record who played.',
			'flight.requests.title' => ({required Object count}) => 'Join requests (${count})',
			'flight.requests.noHandicap' => 'No handicap given',
			'flight.requests.handicap' => ({required Object value}) => 'Handicap ${value}',
			'flight.requests.sentAt' => ({required Object time}) => 'Sent at ${time}',
			'flight.requests.accept' => 'Accept',
			'flight.requests.decline' => 'Decline',
			'flight.requests.accepted' => ({required Object name}) => 'Accepted ${name}.',
			'flight.requests.declined' => ({required Object name}) => 'Declined ${name}.',
			'flight.members.title' => ({required Object accepted, required Object capacity}) => 'Members (${accepted}/${capacity})',
			'flight.members.host' => 'Host',
			'flight.members.you' => 'You',
			'flight.members.call' => ({required Object phone}) => 'Call ${phone}',
			'flight.members.callError' => 'Could not open the phone app.',
			'flight.members.hidden.not_member' => 'Phone numbers are shown only to Flight members.',
			'flight.members.hidden.not_consented' => 'This person has not agreed to share their phone number.',
			'flight.members.attended' => 'Played',
			'flight.members.noShow' => 'No-show',
			'flight.action.requestJoin' => 'Ask to join',
			'flight.action.cancelRequest' => 'Cancel request',
			'flight.action.withdraw' => 'Leave Flight',
			'flight.action.menu' => 'Host options',
			'flight.action.edit' => 'Edit Flight',
			'flight.action.close' => 'Close recruiting',
			'flight.action.reopen' => 'Reopen recruiting',
			'flight.action.cancel' => 'Cancel Flight',
			'flight.action.keep' => 'No',
			'flight.action.recordAttendance' => 'Record who played',
			'flight.action.editAttendance' => 'Edit who played',
			'flight.join.title' => 'Ask to join',
			'flight.join.messageLabel' => 'Message to the Host (optional)',
			'flight.join.messageHint' => 'For example: I play around 18 handicap',
			'flight.join.send' => 'Send request',
			'flight.join.sent' => 'Request sent. Waiting for the Host.',
			'flight.cancelRequest.done' => 'Request cancelled.',
			'flight.withdraw.title' => 'Leave this Flight?',
			'flight.withdraw.body' => 'Your slot opens up for others. The Host will be told.',
			'flight.withdraw.policy' => ({required Object policy}) => 'Course cancellation policy: ${policy}',
			'flight.withdraw.confirm' => 'Leave Flight',
			'flight.withdraw.done' => 'You left the Flight.',
			'flight.withdraw.reasonLabel' => 'Reason (optional)',
			'flight.withdraw.reasonHint' => 'For example: something came up',
			'flight.close.title' => 'Close recruiting?',
			'flight.close.body' => 'The Flight will take no more players and pending requests will be declined. This cannot be reopened.',
			'flight.close.confirm' => 'Close recruiting',
			'flight.close.done' => 'Recruiting closed.',
			'flight.reopen.title' => 'Reopen recruiting?',
			'flight.reopen.body' => 'The course confirmation will be dropped and the Flight goes back to Recruiting. You will need to send the course a new request.',
			'flight.reopen.confirm' => 'Reopen recruiting',
			'flight.reopen.done' => 'Recruiting reopened.',
			'flight.cancel.title' => 'Cancel this Flight?',
			'flight.cancel.body' => 'All members will be told. This cannot be undone.',
			'flight.cancel.reasonLabel' => 'Reason',
			'flight.cancel.reasonHint' => 'For example: heavy rain',
			'flight.cancel.confirm' => 'Cancel Flight',
			'flight.cancel.done' => 'Flight cancelled.',
			'flight.cancel.reasonRequired' => 'Enter a reason.',
			'flight.courseRequest.title' => 'Course request',
			'flight.courseRequest.none' => 'No course request sent',
			'flight.courseRequest.noneHint' => 'You can send it before the Flight is full. The course confirms within its booking hours.',
			'flight.courseRequest.send' => 'Send course request',
			'flight.courseRequest.resend' => 'Send again',
			'flight.courseRequest.wantedTime' => ({required Object time}) => 'Wanted time: ${time}',
			'flight.courseRequest.pendingHint' => 'The course will confirm, decline or propose another time.',
			'flight.courseRequest.confirmedAt' => ({required Object time}) => 'Course confirmed at ${time}',
			'flight.courseRequest.confirmed' => 'Course confirmed',
			'flight.courseRequest.viaAdmin' => 'FlyGolf confirmed on the course\'s behalf',
			'flight.courseRequest.rejected' => 'The course declined the request.',
			'flight.courseRequest.rejectedHint' => 'You can send it again or contact the course.',
			'flight.courseRequest.proposed' => ({required Object proposed, required Object requested}) => 'The course proposes ${proposed} instead of ${requested}',
			'flight.courseRequest.partnerNote' => ({required Object note}) => '“${note}”',
			'flight.courseRequest.respondedAt' => ({required Object time}) => 'Replied at ${time}',
			'flight.courseRequest.waitingHost' => 'Waiting for the Host to answer the new time.',
			'flight.courseRequest.acceptProposal' => 'Take new time',
			'flight.courseRequest.declineProposal' => 'Decline',
			'flight.courseRequest.cancelled' => 'Request cancelled',
			'flight.courseRequest.invalidState' => 'The course request just changed. The latest details are loaded.',
			'flight.courseRequest.accept.title' => 'Take the new time?',
			'flight.courseRequest.accept.body' => ({required Object time}) => 'The Flight time will change to ${time}. Flight members will be told.',
			'flight.courseRequest.accept.confirm' => 'Take new time',
			'flight.courseRequest.accept.done' => 'New time taken. Members will be told.',
			'flight.courseRequest.decline.title' => 'Decline the new time?',
			'flight.courseRequest.decline.body' => 'The request will be cancelled. You can send a new one.',
			'flight.courseRequest.decline.confirm' => 'Decline new time',
			'flight.courseRequest.decline.done' => 'New time declined. The course request is cancelled.',
			'flight.courseRequest.sheet.title' => ({required Object course}) => 'Send a request to ${course}',
			'flight.courseRequest.sheet.wantedTime' => 'Wanted time',
			'flight.courseRequest.sheet.players' => 'Expected players',
			'flight.courseRequest.sheet.playersValue' => ({required Object capacity, required Object accepted}) => '${capacity} (${accepted} so far)',
			'flight.courseRequest.sheet.noteLabel' => 'Note for the course (optional)',
			'flight.courseRequest.sheet.noteHint' => 'For example: need a golf cart',
			'flight.courseRequest.sheet.noteCount' => ({required Object count, required Object max}) => '${count}/${max} characters',
			'flight.courseRequest.sheet.noteTooLong' => ({required Object max, required Object count}) => 'The note can have at most ${max} characters (now ${count}).',
			'flight.courseRequest.sheet.consent' => 'Let the course see my phone number to contact me about this request',
			'flight.courseRequest.sheet.consentRequired' => 'Please agree so the course can contact you to confirm.',
			'flight.courseRequest.sheet.info' => 'This is a request, not a booking. The course will confirm, decline or propose another time.',
			'flight.courseRequest.sheet.submit' => 'Send request',
			'flight.courseRequest.sheet.sending' => 'Sending…',
			'flight.courseRequest.sheet.done' => 'Request sent to the course.',
			'createFlight.title' => 'Create Flight',
			'createFlight.editTitle' => 'Edit Flight',
			'createFlight.course' => 'Course',
			'createFlight.pickCourse' => 'Pick a course',
			'createFlight.courseClosed' => 'This course is temporarily closed, so no Flight can be created.',
			'createFlight.date' => 'Play date',
			'createFlight.time' => 'Planned time',
			'createFlight.intake' => ({required Object windows}) => 'Course takes requests ${windows}',
			'createFlight.noIntake' => 'The course has not published request hours for this day.',
			'createFlight.audience' => 'Audience',
			'createFlight.capacity' => 'Slots (including you)',
			'createFlight.minPlayers' => 'Minimum to play',
			'createFlight.companions' => 'People coming with you',
			'createFlight.companionsHint' => 'People you already invited; they do not need to ask to join.',
			'createFlight.courseLimits' => ({required Object min, required Object max}) => 'The course allows ${min}–${max} players',
			'createFlight.decrease' => ({required Object label}) => 'Decrease ${label}',
			'createFlight.increase' => ({required Object label}) => 'Increase ${label}',
			'createFlight.deadline' => 'Recruiting until',
			'createFlight.deadlineHint' => 'After this time the Flight takes no more players.',
			'createFlight.purpose' => 'Purpose',
			'createFlight.description' => 'Description (optional)',
			'createFlight.descriptionHint' => 'For example: casual round, walking, no betting',
			'createFlight.courseInfo' => 'Course information',
			'createFlight.conditions' => 'Conditions',
			'createFlight.cancelPolicy' => 'Cancellation policy',
			'createFlight.submit' => 'Create Flight',
			'createFlight.save' => 'Save changes',
			'createFlight.created' => 'Flight created.',
			'createFlight.saved' => 'Changes saved.',
			'createFlight.noChanges' => 'Nothing has changed.',
			'createFlight.scheduleNote' => ({required Object minutes}) => 'Changing the course or the day, or moving the time by more than ${minutes} minutes, changes the schedule: members are told the new one.',
			'createFlight.scheduleChange.title' => 'Change the schedule?',
			'createFlight.scheduleChange.body' => ({required Object what}) => 'You are changing the ${what}. Members already in the Flight will be notified of the new schedule.',
			'createFlight.scheduleChange.courseRequest' => 'The current course request will be cancelled. After saving, send a new request for the new schedule.',
			'createFlight.scheduleChange.course' => 'course',
			'createFlight.scheduleChange.day' => 'day',
			'createFlight.scheduleChange.time' => 'time',
			'createFlight.scheduleChange.confirm' => 'Change and save',
			'createFlight.scheduleChange.review' => 'Review',
			'createFlight.staleReloaded' => 'Someone else just edited this Flight. It has been reloaded; check it and save again.',
			'createFlight.error.tooSoon' => ({required Object hours}) => 'The play time must be at least ${hours} hours from now.',
			'createFlight.error.deadlineAfterTee' => 'The deadline must be before the play time.',
			'createFlight.error.deadlinePast' => 'The deadline must be in the future.',
			'createFlight.error.minAboveCapacity' => 'The minimum cannot be more than the slots.',
			'createFlight.error.capacityBelowMembers' => ({required Object count}) => 'Slots cannot be fewer than the ${count} people already in.',
			'createFlight.error.pickCourse' => 'Pick a course.',
			'createFlight.error.pickPurpose' => 'Pick a purpose.',
			'purpose.social' => 'Social',
			'purpose.practice' => 'Practice',
			'purpose.competitive' => 'Competitive',
			'tabs.index' => 'Explore',
			'tabs.flights' => 'Flights',
			'tabs.trips' => 'Trips',
			'tabs.notifications' => 'Alerts',
			'tabs.profile' => 'Profile',
			'tabs.badge' => ({required Object count}) => '${count} new',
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
			'profile.privacy' => 'Privacy',
			'profile.sharePhone' => 'Share my phone number',
			'profile.sharePhoneHint' => 'Members of the same Flight can see your number to get in touch. People outside the Flight cannot.',
			'profile.blocked' => 'Blocked people',
			'placeholder.trips.title' => 'My trips',
			'placeholder.trips.task' => 'T18 · Dec 21',
			'placeholder.trips.items.0' => 'Upcoming, Played, Cancelled',
			'placeholder.trips.items.1' => 'Cancel or leave a Flight',
			'placeholder.trips.items.2' => 'Confirm a time change',
			'placeholder.trips.items.3' => 'Mark as played',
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
			'errors.field.teeTime.INVALID' => 'The play time is not valid.',
			'errors.field.teeTime.TOO_SOON' => 'The play time is too soon. Pick a later time.',
			'errors.field.recruitDeadline.INVALID' => 'The deadline must be before the play time.',
			'errors.field.recruitDeadline.TOO_SOON' => 'The deadline must be in the future.',
			'errors.field.capacity.MIN' => 'Slots cannot be fewer than the people already in.',
			'errors.field.minPlayers.INVALID' => 'The minimum must be at least 2 and not more than the slots.',
			'errors.field.minPlayers.MIN' => 'The minimum is below what the course allows.',
			'errors.field.minPlayers.MAX' => 'The minimum is more than the slots.',
			'errors.field.companionsCount.INVALID' => 'People coming with you must be fewer than the slots.',
			'errors.field.purpose.INVALID' => 'This purpose is not valid. Pick again.',
			'errors.field.purpose.REQUIRED' => 'Pick a purpose.',
			'errors.field.description.MAX' => 'Description can be at most 500 characters.',
			'errors.field.message.MAX' => 'Message can be at most 300 characters.',
			'errors.field.reason.REQUIRED' => 'Enter a reason.',
			'errors.field.reason.MAX' => 'Reason can be at most 300 characters.',
			'notifications.title' => 'Notifications',
			'notifications.readAll' => 'Mark all read',
			'notifications.unread' => 'Unread',
			'notifications.emptyTitle' => 'No notifications yet',
			'notifications.empty' => 'When a Host accepts you, a course confirms or a Flight is rescheduled, you will see it here.',
			'notifications.loadMoreError' => 'Could not load more notifications.',
			'notifications.reason' => ({required Object reason}) => 'Reason: ${reason}',
			'notifications.proposed' => ({required Object time}) => 'Course\'s proposed time: ${time}',
			'notifications.typeUnknown' => 'There is an update on your Flight',
			'notifications.type.member_requested' => 'Someone asked to join your Flight',
			'notifications.type.member_accepted' => 'The Host accepted you into the Flight',
			'notifications.type.member_declined' => 'The Host did not accept your join request',
			'notifications.type.member_declined_expired' => 'Your join request expired because recruiting ended',
			'notifications.type.member_withdrawn' => 'A member left your Flight',
			'notifications.type.flight_cancelled' => 'The Flight was cancelled',
			'notifications.type.flight_schedule_changed' => 'The Host changed the Flight schedule',
			'notifications.type.flight_reminder_24h' => 'Your Flight is within the next 24 hours',
			'notifications.type.recruitment_expired' => 'Recruiting for your Flight has ended',
			'notifications.type.course_request_new' => 'New course request',
			'notifications.type.course_request_confirmed' => 'The course confirmed the Flight',
			'notifications.type.course_request_rejected' => 'The course declined the request',
			'notifications.type.course_request_proposed_time' => 'The course proposed another time',
			'notifications.type.course_request_proposal_accepted' => 'The Host took the course\'s proposed time',
			'notifications.type.course_request_revoked' => 'The course withdrew its confirmation',
			'notifications.type.course_request_cancelled_by_host' => 'The Host cancelled the course request',
			'trips.title' => 'My trips',
			'trips.tabsLabel' => 'Trip group',
			'trips.tab.upcoming' => 'Upcoming',
			'trips.tab.played' => 'Played',
			'trips.tab.cancelled' => 'Cancelled',
			'trips.needsYou' => 'Needs you',
			'trips.others' => 'Other trips',
			'trips.role.host' => 'You are the Host',
			'trips.role.member' => 'You joined',
			'trips.role.requested' => 'Waiting for the Host',
			'trips.action.course_change_proposed' => 'The course proposed another time: accept or decline',
			'trips.action.reconfirm_change' => 'The Host changed the schedule: confirm you are still in',
			'trips.action.record_attendance' => 'Record who played',
			'trips.people' => ({required Object accepted, required Object capacity}) => '${accepted}/${capacity} players',
			'trips.notRecorded' => 'Attendance not recorded yet',
			'trips.youAttended' => 'You: Played',
			'trips.youNoShow' => 'You: No-show',
			'trips.recordedBy' => ({required Object name, required Object time}) => 'Recorded by ${name} at ${time}',
			'trips.flightCancelled' => 'Flight cancelled',
			'trips.reason' => ({required Object reason}) => 'Reason: ${reason}',
			'trips.withdrawn' => 'You left the Flight',
			'trips.declined' => 'Not accepted',
			'trips.expired' => 'Expired: the Host did not answer before the tee time',
			'trips.empty.upcomingTitle' => 'No upcoming trips',
			'trips.empty.upcoming' => 'Find a Flight that fits your schedule, or create one.',
			'trips.empty.find' => 'Find a Flight',
			'trips.empty.playedTitle' => 'No played trips yet',
			'trips.empty.played' => 'Trips past their tee time show up here.',
			'trips.empty.cancelledTitle' => 'No cancelled trips',
			'trips.empty.cancelled' => 'Flights that were cancelled, that you left or were not accepted to show up here.',
			'trips.loadMoreError' => 'Could not load more trips.',
			'attendance.title' => 'Record who played',
			'attendance.hint' => 'Choose Played or No-show for each person, including you.',
			'attendance.editHint' => 'You can edit this record for 7 days after it was first saved.',
			'attendance.attended' => 'Played',
			'attendance.noShow' => 'No-show',
			'attendance.choiceFor' => ({required Object name}) => '${name}: played or no-show',
			'attendance.save' => 'Save record',
			'attendance.saving' => 'Saving…',
			'attendance.saved' => 'Saved who played.',
			'attendance.membersChanged' => 'The member list just changed. Please choose again.',
			'attendance.notAllowed' => 'The tee time has not passed yet, or the 7 days to edit are over.',
			'moderation.memberActions' => ({required Object name}) => 'Options for ${name}',
			'moderation.reportUser' => 'Report this person',
			_ => null,
		} ?? switch (path) {
			'moderation.blockUser' => 'Block this person',
			'moderation.reportUserTitle' => ({required Object name}) => 'Report ${name}',
			'moderation.reportFlight' => 'Report Flight',
			'moderation.reportBody' => 'Pick a reason or describe briefly. The FlyGolf team will review it; the person reported does not learn who reported them.',
			'moderation.reasons.spam' => 'Spam or ads',
			'moderation.reasons.abuse' => 'Inappropriate language',
			'moderation.reasons.noShow' => 'Did not show up',
			'moderation.reasons.fake' => 'Fake information',
			'moderation.reasons.other' => 'Other reason',
			'moderation.detailLabel' => 'More detail (optional)',
			'moderation.detailHint' => 'What happened?',
			'moderation.reasonRequired' => 'Pick a reason or write a description.',
			'moderation.send' => 'Send report',
			'moderation.reported' => 'Report sent. Thank you.',
			'moderation.blockTitle' => ({required Object name}) => 'Block ${name}?',
			'moderation.blockBody' => 'You will not see each other\'s Flights or be able to join them. You can unblock in Profile.',
			'moderation.blockConfirm' => 'Block',
			'moderation.blocked' => ({required Object name}) => 'Blocked ${name}.',
			'moderation.blockedTitle' => 'Blocked people',
			'moderation.blockedLead' => 'These people cannot see your Flights and you cannot see theirs.',
			'moderation.blockedEmptyTitle' => 'You have not blocked anyone',
			'moderation.blockedEmpty' => 'When you block someone from a Flight, they appear here.',
			'moderation.blockedAt' => ({required Object time}) => 'Blocked at ${time}',
			'moderation.unblock' => 'Unblock',
			'moderation.unblockTitle' => ({required Object name}) => 'Unblock ${name}?',
			'moderation.unblockBody' => 'You will see each other\'s Flights again.',
			_ => null,
		};
	}
}
