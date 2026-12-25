import 'dart:async';
import 'dart:convert';

import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import 'package:ionicons/ionicons.dart';
import 'package:material_ui/material_ui.dart';

import '../api/api_error.dart';
import '../api/generated/fly_golf_api.dart';
import '../app/router.dart';
import '../components/form_scaffold.dart';
import '../components/screen_state.dart';
import '../components/sheet.dart';
import '../components/ui/ui.dart';
import '../courses/courses.dart';
import '../i18n/strings.g.dart';
import '../theme/theme.dart';
import '../util/format.dart';
import 'flight_card.dart';
import 'flight_filter_bar.dart';
import 'flights.dart';

/// Longest Flight description the API accepts.
const flightDescriptionMax = 500;

/// Players allowed when the course has no setting for an audience (same default as the API).
const _defaultLimits = (min: 2, max: 4);

/// Audiences a golfer can create (the API has no form for "team" yet).
const _creatable = [AudienceValue.singleJoin, AudienceValue.fullGroup];

/// Default of `flight.important_change_minutes` (API migration 0001), used while the rules do
/// not return it.
const defaultImportantChangeMinutes = 60;

/// Minutes past which moving the tee time counts as a schedule change (BR-08).
int importantChangeMinutes(FlightRules rules) =>
    switch (rules.additionalProperties['importantChangeMinutes']) {
      final int v => v,
      _ => defaultImportantChangeMinutes,
    };

/// What a save would change in the schedule, the way the API decides it: another course, another
/// Vietnam day, or a tee time moved by more than [thresholdMinutes]. Empty: no schedule change.
({bool course, bool day, bool time}) scheduleChange({
  required String oldCourseId,
  required String newCourseId,
  required DateTime oldTee,
  required DateTime newTee,
  required int thresholdMinutes,
}) {
  final course = oldCourseId != newCourseId;
  final day = vietnamDay(oldTee) != vietnamDay(newTee);
  final time =
      !day && newTee.difference(oldTee).inMinutes.abs() > thresholdMinutes;
  return (course: course, day: day, time: time);
}

/// Create Flight (wireframe S5), or edit one when [flightId] is set. When editing, the Host may
/// change the course, day and time (T18.S3) and is warned before a schedule change; the audience
/// stays read-only.
class CreateFlightScreen extends ConsumerWidget {
  const CreateFlightScreen({super.key, this.courseId, this.flightId});

  /// Course chosen in advance (opened from the course screen).
  final String? courseId;
  final String? flightId;

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final t = context.t;
    final id = flightId;
    final rules = ref.watch(flightRulesProvider);
    final purposes = ref.watch(flightPurposesProvider);
    final flight = id == null ? null : ref.watch(flightDetailProvider(id));
    final title = Text(
      id == null ? t.createFlight.title : t.createFlight.editTitle,
    );
    final error = rules.error ?? purposes.error ?? flight?.error;
    final ready =
        rules.hasValue &&
        purposes.hasValue &&
        (flight == null || flight.hasValue);
    if (!ready && error != null) {
      return Scaffold(
        appBar: plainAppBar(title: title),
        body: StateMessage(
          icon: Ionicons.cloudOfflineOutline,
          title: t.screenState.errorTitle,
          message: messageFor(error),
          actionTitle: t.common.retry,
          actionIcon: Ionicons.refresh,
          onAction: () {
            ref.invalidate(flightRulesProvider);
            ref.invalidate(flightPurposesProvider);
            if (id != null) ref.invalidate(flightDetailProvider(id));
          },
        ),
      );
    }
    if (!ready) {
      return Scaffold(
        appBar: plainAppBar(title: title),
        body: const Center(child: CircularProgressIndicator()),
      );
    }
    return _FlightForm(
      title: title,
      rules: rules.value!,
      purposes: purposes.value!,
      flight: flight?.value,
      courseId: courseId,
    );
  }
}

class _FlightForm extends ConsumerStatefulWidget {
  const _FlightForm({
    required this.title,
    required this.rules,
    required this.purposes,
    required this.flight,
    required this.courseId,
  });

  final Widget title;
  final FlightRules rules;
  final List<FlightPurposeItem> purposes;

  /// The Flight being edited (latest from the API), or null when creating.
  final FlightDetail? flight;
  final String? courseId;

  @override
  ConsumerState<_FlightForm> createState() => _FlightFormState();
}

class _FlightFormState extends ConsumerState<_FlightForm> {
  CourseRef? _course;
  ProviderSubscription<AsyncValue<CourseDetail>>? _courseSub;
  String? _configuredFor;

  late DateTime _day; // Vietnam day as a UTC date
  late TimeOfDay _time;
  AudienceValue _audience = AudienceValue.singleJoin;
  int _capacity = 4;
  int _min = 2;
  int _companions = 0;
  late DateTime _deadline;
  bool _deadlineTouched = false;
  bool _timeTouched = false;
  String? _purpose;
  final _description = TextEditingController();

  /// Saving after the schedule warning (the Save button's own busy state covers the other saves).
  bool _saving = false;

  Map<String, String> _fieldErrors = const {};
  String? _topError;

  /// One Idempotency-Key per request body: a retry of the same form reuses it, a changed form
  /// gets a new one (the API refuses a key reused with another body).
  String? _key;
  String? _keyBody;

  bool get _editing => widget.flight != null;

  bool get _courseEdited =>
      _editing && _course?.id != widget.flight!.course.id.value;

  /// The form keeps whole minutes: a saved tee time with seconds is not a change.
  bool get _teeEdited =>
      _editing && !_sameMinute(_tee, widget.flight!.teeTime.value);

  static bool _sameMinute(DateTime a, DateTime b) =>
      a.toUtc().millisecondsSinceEpoch ~/ 60000 ==
      b.toUtc().millisecondsSinceEpoch ~/ 60000;

  DateTime get _tee => vietnamInstant(_day, _time.hour, _time.minute);

  @override
  void initState() {
    super.initState();
    final f = widget.flight;
    if (f != null) {
      final tee = toVietnamTime(f.teeTime.value);
      _day = DateTime.utc(tee.year, tee.month, tee.day);
      _time = TimeOfDay(hour: tee.hour, minute: tee.minute);
      _audience = switch (f.audience) {
        AudienceKnown(:final value) => value,
        _ => AudienceValue.singleJoin,
      };
      _capacity = f.capacity;
      _min = f.minPlayers;
      _companions = f.companionsCount;
      _deadline = f.recruitDeadline.value;
      _deadlineTouched = true;
      _purpose = f.purpose.value;
      _description.text = f.description ?? '';
      _setCourse(CourseRef(f.course.id.value, f.course.name));
    } else {
      _day = vietnamDay(DateTime.now().add(const Duration(days: 1)));
      _time = const TimeOfDay(hour: 7, minute: 0);
      _deadline = _defaultDeadline();
      _purpose = widget.purposes.isEmpty
          ? null
          : widget.purposes.first.code.value;
      final id = widget.courseId;
      if (id != null) _setCourse(CourseRef(id, ''));
    }
  }

  @override
  void didUpdateWidget(covariant _FlightForm oldWidget) {
    super.didUpdateWidget(oldWidget);
    final was = oldWidget.flight;
    final now = widget.flight;
    if (was == null || now == null || was.rowVersion == now.rowVersion) return;
    // Someone else saved meanwhile: fields this user has not changed take the new values, so the
    // next save sends only this user's changes instead of writing the old values back.
    if (_capacity == was.capacity) _capacity = now.capacity;
    if (_min == was.minPlayers) _min = now.minPlayers;
    if (_companions == was.companionsCount) _companions = now.companionsCount;
    if (_deadline.isAtSameMomentAs(was.recruitDeadline.value)) {
      _deadline = now.recruitDeadline.value;
    }
    if (_purpose == was.purpose.value) _purpose = now.purpose.value;
    if (_course?.id == was.course.id.value &&
        now.course.id.value != was.course.id.value) {
      _setCourse(CourseRef(now.course.id.value, now.course.name));
    }
    if (_sameMinute(_tee, was.teeTime.value)) {
      final tee = toVietnamTime(now.teeTime.value);
      _day = DateTime.utc(tee.year, tee.month, tee.day);
      _time = TimeOfDay(hour: tee.hour, minute: tee.minute);
    }
    if (_description.text.trim() == (was.description ?? '').trim()) {
      _description.text = now.description ?? '';
    }
    if (_min > _capacity) _min = _capacity;
  }

  @override
  void dispose() {
    _courseSub?.close();
    _description.dispose();
    super.dispose();
  }

  DateTime _defaultDeadline() {
    final now = DateTime.now();
    var d = _tee.subtract(
      Duration(hours: widget.rules.defaultRecruitDeadlineHoursBefore),
    );
    // Too close to now: fall back to one hour before the tee time.
    if (!d.isAfter(now.add(const Duration(minutes: 30)))) {
      d = _tee.subtract(const Duration(hours: 1));
    }
    return d;
  }

  /// Follows the course details so limits and defaults come from its settings.
  void _setCourse(CourseRef c) {
    _course = c;
    _courseSub?.close();
    _courseSub = ref.listenManual(courseDetailProvider(c.id), (_, next) {
      final detail = next.value;
      if (detail != null && mounted && _configuredFor != detail.id.value) {
        setState(() => _applyCourse(detail));
      }
    }, fireImmediately: true);
  }

  List<AudienceConfig> _configs(CourseDetail c) => [
    for (final cfg in c.audienceConfigs)
      if (cfg.audience case AudienceKnown(:final value)
          when _creatable.contains(value))
        cfg,
  ];

  AudienceConfig? _config(CourseDetail? c) {
    if (c == null) return null;
    for (final cfg in _configs(c)) {
      if (cfg.audience == AudienceKnown(_audience)) return cfg;
    }
    return null;
  }

  ({int min, int max}) _limits(CourseDetail? c) {
    final cfg = _config(c);
    return cfg == null
        ? _defaultLimits
        : (min: cfg.minPlayers < 2 ? 2 : cfg.minPlayers, max: cfg.maxPlayers);
  }

  void _applyCourse(CourseDetail c) {
    _configuredFor = c.id.value;
    _course = CourseRef(c.id.value, c.name);
    if (_editing) {
      if (!_courseEdited) return;
      // Another course may take fewer or more players: keep the counts inside its limits.
      final range = _capacityRange(c);
      _capacity = _capacity.clamp(range.low, range.high);
      _min = _min.clamp(_limits(c).min.clamp(2, _capacity), _capacity);
      return;
    }
    final offered = [
      for (final cfg in _configs(c)) (cfg.audience as AudienceKnown).value,
    ];
    if (offered.isNotEmpty && !offered.contains(_audience)) {
      _audience = offered.first;
    }
    _resetCounts(c);
    if (!_timeTouched) _fitTimeToIntake(c);
  }

  int _minutes(String hhmm) {
    final p = hhmm.split(':');
    return int.parse(p[0]) * 60 + int.parse(p[1]);
  }

  /// The default tee time moves into the course's first intake window of that day when it falls
  /// outside every window (a tee time the course would not take requests for).
  void _fitTimeToIntake(CourseDetail c) {
    final weekday = toVietnamTime(_tee).weekday;
    final windows = [
      for (final w in c.intakeWindows)
        if (w.weekdays.contains(weekday))
          (open: _minutes(w.opensAt), close: _minutes(w.closesAt)),
    ];
    if (windows.isEmpty) return;
    final now = _time.hour * 60 + _time.minute;
    if (windows.any((w) => now >= w.open && now <= w.close)) return;
    windows.sort((a, b) => a.open.compareTo(b.open));
    final start = (windows.first.open + 4) ~/ 5 * 5;
    _time = TimeOfDay(hour: start ~/ 60, minute: start % 60);
    _teeChanged();
  }

  void _resetCounts(CourseDetail? c) {
    final l = _limits(c);
    _capacity = l.max;
    _min = l.min.clamp(2, _capacity);
    _companions = _audience == AudienceValue.fullGroup ? _capacity - 1 : 0;
  }

  /// People already in the Flight besides the Host's companions (edit only).
  int get _accepted => widget.flight?.acceptedCount ?? 1;

  ({int low, int high}) _capacityRange(CourseDetail? c) {
    final l = _limits(c);
    var low = l.min;
    if (_editing) {
      low = [low, _accepted + _companions].reduce((a, b) => a > b ? a : b);
    } else {
      low = [low, 1 + _companions].reduce((a, b) => a > b ? a : b);
    }
    return (low: low, high: l.max < low ? low : l.max);
  }

  void _setCapacity(int v) {
    _capacity = v;
    if (_min > v) _min = v;
    final maxCompanions = v - _accepted;
    if (_companions > maxCompanions) _companions = maxCompanions;
    _fieldErrors = {..._fieldErrors}..remove('capacity');
  }

  /// The Material date and time pickers overlap and overflow above this text scale (dial numbers,
  /// typed time with the keyboard open), so they are capped here; the form itself is not.
  static Widget _pickerText(BuildContext context, Widget? child) =>
      MediaQuery.withClampedTextScaling(maxScaleFactor: 1.5, child: child!);

  Future<void> _pickCourse() async {
    final picked = await pickFlightCourse(
      context,
      _course,
      allowAny: false,
      title: context.t.createFlight.pickCourse,
    );
    final c = picked?.value;
    if (c == null || !mounted) return;
    setState(() {
      _configuredFor = null;
      _fieldErrors = {..._fieldErrors}..remove('course');
      _topError = null;
      _setCourse(c);
    });
  }

  Future<void> _pickDay() async {
    final first = vietnamDay(DateTime.now());
    final d = await showDatePicker(
      context: context,
      initialDate: _day.isBefore(first) ? first : _day,
      firstDate: first,
      lastDate: first.add(const Duration(days: 365)),
      helpText: context.t.createFlight.date,
      builder: _pickerText,
    );
    if (d == null || !mounted) return;
    setState(() {
      _day = DateTime.utc(d.year, d.month, d.day);
      _teeChanged();
    });
  }

  Future<void> _pickTime() async {
    final picked = await showTimePicker(
      context: context,
      initialTime: _time,
      helpText: context.t.createFlight.time,
      builder: _pickerText,
    );
    if (picked == null || !mounted) return;
    _timeTouched = true;
    // Tee times in steps of 5 minutes.
    final total = (picked.hour * 60 + picked.minute + 2) ~/ 5 * 5 % (24 * 60);
    setState(() {
      _time = TimeOfDay(hour: total ~/ 60, minute: total % 60);
      _teeChanged();
    });
  }

  void _teeChanged() {
    _fieldErrors = {..._fieldErrors}
      ..remove('teeTime')
      ..remove('recruitDeadline');
    if (!_deadlineTouched) _deadline = _defaultDeadline();
  }

  Future<void> _pickDeadline() async {
    final t = context.t;
    final first = vietnamDay(DateTime.now());
    final teeDay = vietnamDay(_tee);
    final current = vietnamDay(_deadline);
    final d = await showDatePicker(
      context: context,
      initialDate: current.isBefore(first)
          ? first
          : (current.isAfter(teeDay) ? teeDay : current),
      firstDate: first,
      lastDate: teeDay.isBefore(first) ? first : teeDay,
      helpText: t.createFlight.deadline,
      builder: _pickerText,
    );
    if (d == null || !mounted) return;
    final v = toVietnamTime(_deadline);
    final time = await showTimePicker(
      context: context,
      initialTime: TimeOfDay(hour: v.hour, minute: v.minute),
      helpText: t.createFlight.deadline,
      builder: _pickerText,
    );
    if (time == null || !mounted) return;
    setState(() {
      _deadline = vietnamInstant(
        DateTime.utc(d.year, d.month, d.day),
        time.hour,
        time.minute,
      );
      _deadlineTouched = true;
      _fieldErrors = {..._fieldErrors}..remove('recruitDeadline');
    });
  }

  /// Checks done before sending; the API checks again and its answer wins.
  Map<String, String> _validate() {
    final t = context.t.createFlight.error;
    final now = DateTime.now();
    final e = <String, String>{};
    if (_course == null) e['course'] = t.pickCourse;
    if ((!_editing || _teeEdited) &&
        _tee.isBefore(
          now.add(Duration(hours: widget.rules.minLeadTimeHours)),
        )) {
      e['teeTime'] = t.tooSoon(hours: widget.rules.minLeadTimeHours);
    }
    if (!_deadline.isBefore(_tee)) {
      e['recruitDeadline'] = t.deadlineAfterTee;
    } else if (!_deadline.isAfter(now)) {
      e['recruitDeadline'] = t.deadlinePast;
    }
    if (_min > _capacity) e['minPlayers'] = t.minAboveCapacity;
    if (_editing && _capacity < _accepted + _companions) {
      e['capacity'] = t.capacityBelowMembers(count: _accepted + _companions);
    }
    if (_purpose == null) e['purpose'] = t.pickPurpose;
    return e;
  }

  static const _formFields = {
    'course',
    'teeTime',
    'capacity',
    'minPlayers',
    'companionsCount',
    'recruitDeadline',
    'purpose',
    'description',
  };

  void _showApiError(ApiError e) {
    final fields = <String, String>{};
    String? top;
    if (e.code == 'VALIDATION_FAILED' && e.fields.isNotEmpty) {
      for (final f in e.fields) {
        final key = f.field == 'courseId' ? 'course' : f.field;
        if (_formFields.contains(key)) {
          fields[key] = fieldMessage(f);
        } else {
          top ??= fieldMessage(f);
        }
      }
    } else {
      top = messageFor(e);
    }
    setState(() {
      _fieldErrors = fields;
      _topError = top;
    });
  }

  Future<void> _submit() async {
    final errors = _validate();
    setState(() {
      _fieldErrors = errors;
      _topError = null;
    });
    if (errors.isNotEmpty) return;
    if (_editing) {
      await _save();
    } else {
      await _create();
    }
  }

  Future<void> _create() async {
    final t = context.t;
    final course = _course!;
    final description = _description.text.trim();
    final input = CreateFlightInput(
      courseId: Uuid(course.id),
      teeTime: DateTime2(_tee.toUtc()),
      audience: _audience == AudienceValue.fullGroup
          ? CreateFlightInputAudience.fullGroup
          : CreateFlightInputAudience.singleJoin,
      capacity: _capacity,
      minPlayers: _min,
      companionsCount: _audience == AudienceValue.fullGroup ? _companions : 0,
      recruitDeadline: DateTime2(_deadline.toUtc()),
      purpose: FlightPurpose(_purpose!),
      description: description.isEmpty ? null : description,
    );
    final body = jsonEncode(input.toJson());
    if (_key == null || _keyBody != body) {
      _key = newIdempotencyKey();
      _keyBody = body;
    }
    try {
      final created = await ref
          .read(flightCreatorProvider)
          .create(input, _key!);
      if (!mounted) return;
      ScaffoldMessenger.maybeOf(context)
        ?..hideCurrentSnackBar()
        ..showSnackBar(SnackBar(content: Text(t.createFlight.created)));
      final id = created.id.value;
      context.go(
        widget.courseId != null
            ? Routes.flightAtCourse(widget.courseId!, id)
            : Routes.flight(id),
      );
    } on ApiError catch (e) {
      if (mounted) _showApiError(e);
    }
  }

  /// Asks before a schedule change (members are told, the course request is cancelled). True when
  /// there is none or the Host agrees.
  ({bool course, bool day, bool time}) _scheduleChange(FlightDetail f) =>
      scheduleChange(
        oldCourseId: f.course.id.value,
        newCourseId: _course!.id,
        oldTee: f.teeTime.value,
        newTee: _tee,
        thresholdMinutes: importantChangeMinutes(widget.rules),
      );

  bool _needsScheduleConfirm(FlightDetail f) {
    final c = _scheduleChange(f);
    return c.course || c.day || c.time;
  }

  Future<bool> _confirmSchedule(FlightDetail f) async {
    final change = _scheduleChange(f);
    final t = context.t.createFlight.scheduleChange;
    final what = [
      if (change.course) t.course,
      if (change.day) t.day,
      if (change.time) t.time,
    ].join(', ');
    final open = switch (f.courseRequestStatus) {
      CourseRequestStatusKnown(
        value: CourseRequestStatusValue.pending ||
            CourseRequestStatusValue.changeRequested ||
            CourseRequestStatusValue.confirmed,
      ) =>
        true,
      _ => false,
    };
    final ok = await showAppSheet<bool>(
      context,
      title: t.title,
      builder: (ctx) => Column(
        mainAxisSize: MainAxisSize.min,
        crossAxisAlignment: CrossAxisAlignment.stretch,
        spacing: AppSpacing.md,
        children: [
          Text(t.body(what: what), style: AppTypography.body.onSurface),
          if (open)
            Text(
              t.courseRequest,
              key: const ValueKey('schedule-course-request'),
              style: AppTypography.body.onSurface,
            ),
          AppButton(
            key: const ValueKey('confirm-schedule'),
            title: t.confirm,
            fullWidth: true,
            onPressed: () => Navigator.of(ctx).pop(true),
          ),
          AppButton(
            title: t.review,
            variant: ButtonVariant.ghost,
            fullWidth: true,
            onPressed: () => Navigator.of(ctx).pop(false),
          ),
        ],
      ),
    );
    return ok ?? false;
  }

  Future<void> _save() async {
    final t = context.t;
    final f = widget.flight!;
    final description = _description.text.trim();
    final input = UpdateFlightInput(
      rowVersion: f.rowVersion,
      courseId: _courseEdited ? Uuid(_course!.id) : null,
      teeTime: _teeEdited ? DateTime2(_tee.toUtc()) : null,
      capacity: _capacity != f.capacity ? _capacity : null,
      minPlayers: _min != f.minPlayers ? _min : null,
      companionsCount: _companions != f.companionsCount ? _companions : null,
      recruitDeadline: _deadline.isAtSameMomentAs(f.recruitDeadline.value)
          ? null
          : DateTime2(_deadline.toUtc()),
      purpose: _purpose != f.purpose.value ? FlightPurpose(_purpose!) : null,
      // An empty string clears the description (the API stores it as null).
      description: description != (f.description ?? '').trim()
          ? description
          : null,
    );
    if (input.toJson().length == 1) {
      ScaffoldMessenger.maybeOf(context)
        ?..hideCurrentSnackBar()
        ..showSnackBar(SnackBar(content: Text(t.createFlight.noChanges)));
      return;
    }
    if (_needsScheduleConfirm(f)) {
      // Not awaited: the Save button must not spin while the warning is open.
      unawaited(_confirmThenSend(f, input));
      return;
    }
    await _send(f, input);
  }

  /// After the Host agrees to the schedule change, saves while the Save button shows progress
  /// (and ignores taps).
  Future<void> _confirmThenSend(FlightDetail f, UpdateFlightInput input) async {
    if (!await _confirmSchedule(f) || !mounted) return;
    setState(() => _saving = true);
    try {
      await _send(f, input);
    } finally {
      if (mounted) setState(() => _saving = false);
    }
  }

  Future<void> _send(FlightDetail f, UpdateFlightInput input) async {
    final t = context.t;
    try {
      await ref.read(flightDetailProvider(f.id.value).notifier).edit(input);
      if (!mounted) return;
      ScaffoldMessenger.maybeOf(context)
        ?..hideCurrentSnackBar()
        ..showSnackBar(SnackBar(content: Text(t.createFlight.saved)));
      context.pop();
    } on ApiError catch (e) {
      if (!mounted) return;
      if (e.code == 'STALE_VERSION') {
        // The details are being reloaded; didUpdateWidget keeps this user's changes.
        setState(() => _topError = t.createFlight.staleReloaded);
      } else if (e.code == 'INVALID_STATE' || e.code == 'NOT_FOUND') {
        ScaffoldMessenger.maybeOf(context)
          ?..hideCurrentSnackBar()
          ..showSnackBar(SnackBar(content: Text(messageFor(e))));
        context.pop();
      } else {
        _showApiError(e);
      }
    }
  }

  @override
  Widget build(BuildContext context) {
    final t = context.t;
    final courseId = _course?.id;
    final courseAsync = courseId == null
        ? null
        : ref.watch(courseDetailProvider(courseId));
    final course = courseAsync?.value;
    final closed =
        !_editing && course?.operatingStatus == CourseOperatingStatus.closed;
    final limits = _limits(course);
    final cap = _capacityRange(course);
    final offered = course == null
        ? _creatable
        : [
            for (final cfg in _configs(course))
              (cfg.audience as AudienceKnown).value,
          ];
    final audiences = offered.isEmpty ? _creatable : offered;
    final cfg = _config(course);
    final top = closed ? t.createFlight.courseClosed : _topError;

    return Scaffold(
      backgroundColor: AppColors.surfaceMuted,
      appBar: plainAppBar(title: widget.title),
      body: ListView(
        padding: const EdgeInsets.all(AppSpacing.lg),
        children: [
          for (final w in [
            if (_editing)
              _Note(
                text: t.createFlight.scheduleNote(
                  minutes: importantChangeMinutes(widget.rules),
                ),
              ),
            _Section(
              children: [
                _PickerRow(
                  label: t.createFlight.course,
                  value:
                      course?.name ??
                      (_course?.name.isNotEmpty == true
                          ? _course!.name
                          : t.createFlight.pickCourse),
                  icon: Ionicons.flagOutline,
                  error: _fieldErrors['course'],
                  onTap: _editing || widget.courseId == null
                      ? _pickCourse
                      : null,
                ),
                if (courseAsync case AsyncError(:final error))
                  Text(
                    messageFor(error),
                    style: AppTypography.caption.copyWith(
                      color: AppColors.danger,
                    ),
                  ),
                _PickerRow(
                  label: t.createFlight.date,
                  value: formatDay(_tee, t),
                  icon: Ionicons.calendarOutline,
                  onTap: _pickDay,
                ),
                _PickerRow(
                  label: t.createFlight.time,
                  value: formatClock(_tee),
                  icon: Ionicons.timeOutline,
                  error: _fieldErrors['teeTime'],
                  onTap: _pickTime,
                ),
                if (course != null)
                  Text(
                    _intakeText(course, t),
                    style: AppTypography.caption.muted,
                  ),
              ],
            ),
            _Section(
              children: [
                // One screen reader item: "Audience, <value>" (edit) or the segmented control,
                // which reads its own label (create).
                if (_editing)
                  MergeSemantics(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.stretch,
                      spacing: AppSpacing.md,
                      children: [
                        Text(
                          t.createFlight.audience,
                          style: AppTypography.caption.muted,
                        ),
                        Text(
                          audienceLabel(AudienceKnown(_audience), t),
                          style: AppTypography.body.onSurface,
                        ),
                      ],
                    ),
                  )
                else ...[
                  ExcludeSemantics(
                    child: Text(
                      t.createFlight.audience,
                      style: AppTypography.caption.muted,
                    ),
                  ),
                  AppSegmented<AudienceValue>(
                    semanticsLabel: t.createFlight.audience,
                    options: [
                      for (final a in audiences)
                        SegmentOption(a, audienceLabel(AudienceKnown(a), t)),
                    ],
                    value: _audience,
                    onChanged: (a) => setState(() {
                      _audience = a;
                      _resetCounts(course);
                    }),
                  ),
                ],
                Semantics(
                  container: true,
                  child: Text(
                    t.createFlight.courseLimits(
                      min: limits.min,
                      max: limits.max,
                    ),
                    style: AppTypography.caption.muted,
                  ),
                ),
                _Counter(
                  label: t.createFlight.capacity,
                  value: _capacity,
                  min: cap.low,
                  max: cap.high,
                  error: _fieldErrors['capacity'],
                  onChanged: (v) => setState(() => _setCapacity(v)),
                ),
                _Counter(
                  label: t.createFlight.minPlayers,
                  value: _min,
                  min: limits.min > _capacity ? _capacity : limits.min,
                  max: _capacity,
                  error: _fieldErrors['minPlayers'],
                  onChanged: (v) => setState(() {
                    _min = v;
                    _fieldErrors = {..._fieldErrors}..remove('minPlayers');
                  }),
                ),
                if (_audience == AudienceValue.fullGroup)
                  _Counter(
                    label: t.createFlight.companions,
                    hint: t.createFlight.companionsHint,
                    value: _companions,
                    min: 0,
                    max: _capacity - _accepted,
                    error: _fieldErrors['companionsCount'],
                    onChanged: (v) => setState(() => _companions = v),
                  ),
              ],
            ),
            _Section(
              children: [
                _PickerRow(
                  label: t.createFlight.deadline,
                  value: formatDeadline(_deadline),
                  icon: Ionicons.hourglassOutline,
                  hint: t.createFlight.deadlineHint,
                  error: _fieldErrors['recruitDeadline'],
                  onTap: _pickDeadline,
                ),
                Semantics(
                  container: true,
                  child: Text(
                    t.createFlight.purpose,
                    style: AppTypography.caption.muted,
                  ),
                ),
                Wrap(
                  spacing: AppSpacing.sm,
                  runSpacing: AppSpacing.sm,
                  children: [
                    for (final p in widget.purposes)
                      AppChip(
                        label: purposeLabel(p.code.value, t, p.label),
                        selected: _purpose == p.code.value,
                        onTap: () => setState(() {
                          _purpose = p.code.value;
                          _fieldErrors = {..._fieldErrors}..remove('purpose');
                        }),
                      ),
                  ],
                ),
                if (_fieldErrors['purpose'] != null)
                  _ErrorText(_fieldErrors['purpose']!),
                AppInput(
                  label: t.createFlight.description,
                  controller: _description,
                  placeholder: t.createFlight.descriptionHint,
                  maxLength: flightDescriptionMax,
                  minLines: 3,
                  maxLines: 6,
                  keyboardType: TextInputType.multiline,
                  textInputAction: TextInputAction.newline,
                  textCapitalization: TextCapitalization.sentences,
                  errorText: _fieldErrors['description'],
                ),
              ],
            ),
            if (cfg != null) _CourseInfo(config: cfg),
          ])
            Padding(
              padding: const EdgeInsets.only(bottom: AppSpacing.md),
              child: Semantics(container: true, child: w),
            ),
        ],
      ),
      bottomNavigationBar: BottomBar(
        children: [
          if (top != null) _ErrorText(top),
          AppButton(
            title: _editing ? t.createFlight.save : t.createFlight.submit,
            fullWidth: true,
            disabled: closed,
            loading: _saving,
            loadingTitle: t.common.processing,
            onPressed: _submit,
          ),
        ],
      ),
    );
  }

  String _intakeText(CourseDetail c, Translations t) {
    final weekday = toVietnamTime(_tee).weekday;
    final windows = [
      for (final w in c.intakeWindows)
        if (w.weekdays.contains(weekday)) '${w.opensAt}–${w.closesAt}',
    ];
    return windows.isEmpty
        ? t.createFlight.noIntake
        : t.createFlight.intake(windows: windows.join(', '));
  }
}

class _Section extends StatelessWidget {
  const _Section({required this.children});

  final List<Widget> children;

  @override
  Widget build(BuildContext context) => AppCard(
    child: Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      spacing: AppSpacing.md,
      children: children,
    ),
  );
}

class _Note extends StatelessWidget {
  const _Note({required this.text});

  final String text;

  @override
  Widget build(BuildContext context) => Container(
    padding: const EdgeInsets.all(AppSpacing.md),
    decoration: BoxDecoration(
      color: AppColors.surface,
      borderRadius: BorderRadius.circular(AppRadius.card),
      border: Border.all(color: AppColors.border),
    ),
    child: Row(
      crossAxisAlignment: CrossAxisAlignment.start,
      spacing: AppSpacing.sm,
      children: [
        const ExcludeSemantics(
          child: Icon(
            Ionicons.informationCircleOutline,
            size: 20,
            color: AppColors.textMuted,
          ),
        ),
        Expanded(child: Text(text, style: AppTypography.body.muted)),
      ],
    ),
  );
}

class _ErrorText extends StatelessWidget {
  const _ErrorText(this.text);

  final String text;

  @override
  Widget build(BuildContext context) => Semantics(
    liveRegion: true,
    child: Row(
      crossAxisAlignment: CrossAxisAlignment.start,
      spacing: AppSpacing.xs,
      children: [
        const Padding(
          padding: EdgeInsets.only(top: 2),
          child: Icon(Ionicons.alertCircle, size: 16, color: AppColors.danger),
        ),
        Expanded(
          child: Text(
            text,
            style: AppTypography.caption.copyWith(color: AppColors.danger),
          ),
        ),
      ],
    ),
  );
}

/// A field that opens a picker. Read-only (no chevron, not a button) when [onTap] is null.
class _PickerRow extends StatelessWidget {
  const _PickerRow({
    required this.label,
    required this.value,
    required this.icon,
    this.onTap,
    this.error,
    this.hint,
  });

  final String label;
  final String value;
  final IconData icon;
  final VoidCallback? onTap;
  final String? error;
  final String? hint;

  @override
  Widget build(BuildContext context) => Column(
    crossAxisAlignment: CrossAxisAlignment.stretch,
    spacing: AppSpacing.xs,
    children: [
      Semantics(
        button: onTap != null,
        label: '$label: $value',
        hint: error ?? hint,
        excludeSemantics: true,
        child: InkWell(
          onTap: onTap,
          borderRadius: BorderRadius.circular(AppRadius.input),
          child: Container(
            constraints: const BoxConstraints(minHeight: AppSize.inputHeight),
            padding: const EdgeInsets.symmetric(
              horizontal: AppSpacing.md,
              vertical: AppSpacing.sm,
            ),
            decoration: BoxDecoration(
              color: onTap == null
                  ? AppColors.surfaceMuted
                  : AppColors.surfaceInput,
              borderRadius: BorderRadius.circular(AppRadius.input),
              border: Border.all(
                color: error != null ? AppColors.danger : AppColors.border,
              ),
            ),
            child: Row(
              spacing: AppSpacing.md,
              children: [
                Icon(icon, size: 20, color: AppColors.textMuted),
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    spacing: 2,
                    children: [
                      Text(label, style: AppTypography.caption.muted),
                      Text(value, style: AppTypography.bodyStrong.onSurface),
                    ],
                  ),
                ),
                if (onTap != null)
                  const Icon(
                    Ionicons.chevronForward,
                    size: 18,
                    color: AppColors.textMuted,
                  ),
              ],
            ),
          ),
        ),
      ),
      if (error != null)
        _ErrorText(error!)
      else if (hint != null)
        // Already read as the row's hint.
        ExcludeSemantics(
          child: Text(hint!, style: AppTypography.caption.muted),
        ),
    ],
  );
}

/// Number with − and + buttons (44 pt targets), kept between [min] and [max].
class _Counter extends StatelessWidget {
  const _Counter({
    required this.label,
    required this.value,
    required this.min,
    required this.max,
    required this.onChanged,
    this.error,
    this.hint,
  });

  final String label;
  final int value;
  final int min;
  final int max;
  final ValueChanged<int> onChanged;
  final String? error;
  final String? hint;

  @override
  Widget build(BuildContext context) {
    final t = context.t.createFlight;
    Widget button(IconData icon, String tooltip, int next, bool enabled) =>
        IconButton(
          tooltip: tooltip,
          onPressed: enabled ? () => onChanged(next) : null,
          constraints: const BoxConstraints(
            minWidth: AppSize.hitSlopMin,
            minHeight: AppSize.hitSlopMin,
          ),
          style: IconButton.styleFrom(
            side: const BorderSide(color: AppColors.border),
          ),
          color: AppColors.primary,
          icon: Icon(icon, size: 20),
        );
    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      spacing: AppSpacing.xs,
      children: [
        Row(
          spacing: AppSpacing.sm,
          children: [
            Expanded(
              child: Semantics(
                label: label,
                value: '$value',
                excludeSemantics: true,
                child: Text(label, style: AppTypography.body.onSurface),
              ),
            ),
            button(
              Ionicons.remove,
              t.decrease(label: label),
              value - 1,
              value > min,
            ),
            // The value is read with the label.
            ExcludeSemantics(
              child: SizedBox(
                width: 36,
                child: Text(
                  '$value',
                  textAlign: TextAlign.center,
                  style: AppTypography.heading.onSurface,
                ),
              ),
            ),
            button(
              Ionicons.add,
              t.increase(label: label),
              value + 1,
              value < max,
            ),
          ],
        ),
        if (error != null)
          _ErrorText(error!)
        else if (hint != null)
          Semantics(
            container: true,
            child: Text(hint!, style: AppTypography.caption.muted),
          ),
      ],
    );
  }
}

/// Conditions, cancellation policy and reference price of the course for the chosen audience.
class _CourseInfo extends StatelessWidget {
  const _CourseInfo({required this.config});

  final AudienceConfig config;

  @override
  Widget build(BuildContext context) {
    final t = context.t;
    final c = config;
    final price = c.referencePricePerPersonVnd;
    final rows = <(String, String)>[
      if ((c.eligibilityText ?? '').isNotEmpty)
        (t.createFlight.conditions, c.eligibilityText!),
      if ((c.cancellationPolicyText ?? '').isNotEmpty)
        (t.createFlight.cancelPolicy, c.cancellationPolicyText!),
      if (price != null)
        (
          t.course.detail.price,
          t.course.detail.pricePerPerson(
            price: formatVnd(price.value, t.$meta.locale),
          ),
        ),
    ];
    return _Section(
      children: [
        Semantics(
          header: true,
          child: Text(
            t.createFlight.courseInfo,
            style: AppTypography.heading.onSurface,
          ),
        ),
        for (final (label, value) in rows)
          MergeSemantics(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              spacing: 2,
              children: [
                Text(label, style: AppTypography.caption.muted),
                Text(value, style: AppTypography.body.onSurface),
              ],
            ),
          ),
        Text(
          t.course.updatedAt(
            time: formatUpdatedAt(c.updatedAt.value),
            source: sourceLabel(c.source, t),
          ),
          style: AppTypography.caption.muted,
        ),
      ],
    );
  }
}
