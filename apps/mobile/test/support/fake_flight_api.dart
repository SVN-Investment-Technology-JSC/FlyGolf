import 'dart:convert';

import 'package:dio/dio.dart';

import 'fake_adapter.dart';

/// In-memory Flight API for widget and provider tests (tracker EP1.7.S2).
///
/// Follows the contract in `docs/api/openapi.yaml` and mirrors the rules of SE1's
/// `apps/api/src/flights/flights.service.ts`: the same status transitions, `allowedActions`,
/// member and phone visibility, list filters and error codes. Plug it into [FakeAdapter]:
///
/// ```dart
/// final api = FakeFlightApi()..seedFlight(...);
/// final adapter = FakeAdapter(api.handle);
/// ```
///
/// Switch [viewerId] to act as another user. [failNext] makes the next matching request fail, to
/// drive error states. Requests outside the Flight API go to [fallback] (404 by default).
class FakeFlightApi {
  FakeFlightApi({DateTime Function()? now, this.fallback})
    : _now = now ?? DateTime.now {
    for (final u in [host, golfer, otherGolfer]) {
      users[u.id] = u;
    }
    courses[course.id] = course;
    courses[closedCourse.id] = closedCourse;
  }

  final DateTime Function() _now;
  final Handler? fallback;

  static const host = FakeUser(
    id: '00000000-0000-4000-8000-0000000000a1',
    displayName: 'Host Minh',
    phone: '+84900000101',
  );
  static const golfer = FakeUser(
    id: '00000000-0000-4000-8000-0000000000a2',
    displayName: 'Golfer Lan',
    phone: '+84900000102',
    handicap: 18,
  );
  static const otherGolfer = FakeUser(
    id: '00000000-0000-4000-8000-0000000000a3',
    displayName: 'Golfer Hùng',
    phone: '+84900000103',
    phoneConsented: false,
  );
  static const course = FakeCourse(
    id: '00000000-0000-4000-8000-0000000000c1',
    name: 'Sân Golf Tân Sơn Nhất',
  );
  static const closedCourse = FakeCourse(
    id: '00000000-0000-4000-8000-0000000000c2',
    name: 'Sân Golf Long Biên',
    areaName: 'Long Biên',
    city: 'Hà Nội',
    operatingStatus: 'closed',
  );

  final users = <String, FakeUser>{};
  final courses = <String, FakeCourse>{};
  final flights = <String, FakeFlight>{};
  final requests = <RequestOptions>[];

  /// `(blockerId, blockedId)` pairs. A block either way hides the host's Flights from the viewer.
  final blocks = <(String, String)>{};

  /// Reports sent with `POST /reports`, as request bodies.
  final reports = <Map<String, Object?>>[];

  /// When each block was made, for `GET /me/blocks`.
  final blockedAt = <(String, String), DateTime>{};

  /// The signed-in user. Defaults to [golfer].
  String viewerId = golfer.id;

  int minLeadTimeHours = 2;
  int defaultRecruitDeadlineHoursBefore = 12;
  int importantChangeMinutes = 60;
  List<Map<String, Object?>> purposes = [
    {'code': 'social', 'label': 'Giao lưu', 'sortOrder': 1},
    {'code': 'practice', 'label': 'Luyện tập', 'sortOrder': 2},
    {'code': 'competitive', 'label': 'Thi đấu vui', 'sortOrder': 3},
  ];

  int _seq = 0;
  final _failures = <_Failure>[];

  String _uuid(String kind) =>
      '00000000-0000-4000-8000-${kind.padRight(4, '0')}${(++_seq).toString().padLeft(8, '0')}';

  /// Adds a Flight in a given state. Members are `(user, status)` pairs besides the host.
  FakeFlight seedFlight({
    String? id,
    FakeUser hostUser = host,
    FakeCourse? at,
    Duration teeIn = const Duration(days: 2),
    Duration? deadlineIn,
    String audience = 'single_join',
    int capacity = 4,
    int minPlayers = 2,
    int companions = 0,
    String status = 'recruiting',
    bool recruitingClosed = false,
    bool belowMinimum = false,
    String purpose = 'social',
    String? description,
    List<(FakeUser, String)> members = const [],
    String? courseRequestStatus,
  }) {
    users[hostUser.id] = hostUser;
    final now = _now();
    final tee = now.add(teeIn);
    final f = FakeFlight(
      id: id ?? _uuid('f'),
      courseId: (at ?? course).id,
      hostId: hostUser.id,
      teeTime: tee,
      recruitDeadline: deadlineIn == null
          ? tee.subtract(const Duration(hours: 12))
          : now.add(deadlineIn),
      audience: audience,
      capacity: capacity,
      minPlayers: minPlayers,
      companions: companions,
      status: status,
      purpose: purpose,
      description: description,
      createdAt: now,
    )..recruitingClosed = recruitingClosed;
    f.belowMinimum = belowMinimum;
    if (at != null) courses[at.id] = at;
    f.members.add(
      FakeMember(
        id: _uuid('m'),
        userId: hostUser.id,
        status: 'accepted',
        isHost: true,
        requestedAt: now,
      ),
    );
    for (final (u, s) in members) {
      users[u.id] = u;
      f.members.add(
        FakeMember(
          id: _uuid('m'),
          userId: u.id,
          status: s,
          isHost: false,
          requestedAt: now,
        ),
      );
    }
    if (courseRequestStatus != null) {
      f.courseRequest = {
        'id': _uuid('r'),
        'status': courseRequestStatus,
        'requestedTeeTime': _iso(tee),
        'proposedTeeTime': null,
        'partnerNote': null,
        'respondedAt': courseRequestStatus == 'pending' ? null : _iso(now),
        'confirmedVia': courseRequestStatus == 'confirmed' ? 'partner' : null,
      };
    }
    flights[f.id] = f;
    return f;
  }

  /// The next request whose method matches and whose path contains [pathPart] fails once.
  /// `status: 0` simulates no network.
  void failNext(
    String method,
    String pathPart, {
    int status = 500,
    String code = 'INTERNAL_ERROR',
  }) => _failures.add(_Failure(method, pathPart, status, code));

  /// [FakeAdapter] handler.
  Future<(int, Object?)> handle(RequestOptions o) async {
    requests.add(o);
    final path = Uri.parse(o.path).path;
    final failure = _failures
        .where((f) => f.method == o.method && path.contains(f.pathPart))
        .firstOrNull;
    if (failure != null) {
      _failures.remove(failure);
      if (failure.status == 0) {
        throw DioException.connectionError(
          requestOptions: o,
          reason: 'offline',
        );
      }
      return _error(failure.status, failure.code);
    }
    try {
      final r = _route(o.method, path, o);
      if (r != null) return r;
    } on _ApiFailure catch (e) {
      return e.response;
    }
    return fallback?.call(o) ?? _error(404, 'NOT_FOUND');
  }

  (int, Object?)? _route(String method, String path, RequestOptions o) {
    final seg = path.split('/').where((s) => s.isNotEmpty).toList();
    final i = seg.indexOf('flights');
    if (method == 'GET' && seg.isNotEmpty && seg.last == 'flight-purposes') {
      return (200, {'items': purposes});
    }
    if (method == 'GET' &&
        seg.length >= 2 &&
        seg[seg.length - 2] == 'settings' &&
        seg.last == 'flight-rules') {
      return (
        200,
        {
          'minLeadTimeHours': minLeadTimeHours,
          'defaultRecruitDeadlineHoursBefore':
              defaultRecruitDeadlineHoursBefore,
        },
      );
    }
    // The generated client sends a JSON string; plain Dio calls send a map.
    final raw = o.data is String ? jsonDecode(o.data as String) : o.data;
    final body = (raw is Map ? raw : const {}).cast<String, Object?>();
    final moderation = _moderation(method, seg, body);
    if (moderation != null) return moderation;
    if (i < 0) return null;
    final rest = seg.sublist(i + 1);
    if (rest.isEmpty) {
      if (method == 'GET') return (200, _list(o.queryParameters));
      if (method == 'POST') {
        final key = o.headers.entries
            .where((e) => e.key.toLowerCase() == 'idempotency-key')
            .map((e) => '${e.value}')
            .firstOrNull;
        return (201, _create(body, key));
      }
      return null;
    }
    final f = _find(rest[0]);
    if (rest.length == 1) {
      if (method == 'GET') return (200, _detail(_visible(f)));
      if (method == 'PATCH') return (200, _update(f, body));
      return null;
    }
    final action = rest.sublist(1).join('/');
    return switch ((method, action)) {
      ('POST', 'close-recruitment') => (200, _closeRecruitment(f)),
      ('POST', 'reopen-recruitment') => (200, _reopenRecruitment(f)),
      ('POST', 'cancel') => (200, _cancel(f, body)),
      ('POST', 'join-requests') => (201, _join(f, body)),
      ('DELETE', 'join-requests/mine') => (200, _cancelJoin(f)),
      ('POST', 'withdraw') => (200, _withdraw(f, body)),
      ('POST', 'attendance') => (200, _attendance(f, body)),
      ('POST', 'course-request') => (201, _sendCourseRequest(f, body)),
      ('POST', 'course-request/accept-proposal') => (200, _acceptProposal(f)),
      ('POST', 'course-request/decline-proposal') => (200, _declineProposal(f)),
      _ when rest.length == 4 && rest[1] == 'members' && method == 'POST' =>
        switch (rest[3]) {
          'accept' => (200, _accept(f, rest[2])),
          'decline' => (200, _decline(f, rest[2])),
          _ => null,
        },
      _ => null,
    };
  }

  // ---------------------------------------------------------------- reads

  Map<String, Object?> _list(Map<String, dynamic> q) {
    final now = _now();
    final fields = <Map<String, Object?>>[];
    final date = q['date']?.toString();
    if (date != null &&
        date.isNotEmpty &&
        !RegExp(r'^\d{4}-\d{2}-\d{2}$').hasMatch(date)) {
      fields.add(_field('date', 'INVALID'));
    }
    final courseId = q['courseId']?.toString();
    if (courseId != null && courseId.isNotEmpty && !_isUuid(courseId)) {
      fields.add(_field('courseId', 'INVALID'));
    }
    if (fields.isNotEmpty) throw _ApiFailure.validation(fields);
    final onlyOpen = q['hasOpenSlots']?.toString() != 'false';
    final page = int.tryParse('${q['page'] ?? ''}') ?? 1;
    final pageSize = (int.tryParse('${q['pageSize'] ?? ''}') ?? 20).clamp(
      1,
      50,
    );

    final matches = flights.values.where((f) {
      if (!(f.status == 'recruiting' || f.status == 'ready')) return false;
      if (f.audience == 'full_group' || f.recruitingClosed) return false;
      if (f.teeTime.isBefore(now) || !f.recruitDeadline.isAfter(now)) {
        return false;
      }
      if (date != null && date.isNotEmpty && _vnDate(f.teeTime) != date) {
        return false;
      }
      if (courseId != null && courseId.isNotEmpty && f.courseId != courseId) {
        return false;
      }
      if (onlyOpen && _openSlots(f) <= 0) return false;
      if (_blocked(f)) return false;
      return true;
    }).toList()..sort((a, b) => a.teeTime.compareTo(b.teeTime));

    return {
      'page': page,
      'pageSize': pageSize,
      'total': matches.length,
      'items': matches
          .skip((page - 1) * pageSize)
          .take(pageSize)
          .map(_summary)
          .toList(),
    };
  }

  FakeFlight _find(String id) {
    final f = flights[id];
    if (f == null || (f.status == 'draft' && f.hostId != viewerId)) {
      throw _ApiFailure(404, 'NOT_FOUND');
    }
    return f;
  }

  /// Reading and joining a Flight are hidden from users blocked by or blocking its host.
  FakeFlight _visible(FakeFlight f) {
    if (_blocked(f)) throw _ApiFailure(404, 'NOT_FOUND');
    return f;
  }

  bool _blocked(FakeFlight f) =>
      blocks.contains((viewerId, f.hostId)) ||
      blocks.contains((f.hostId, viewerId));

  // ---------------------------------------------------------------- writes

  /// `Idempotency-Key` → (viewer, request body, created Flight), as the API keeps them.
  final _idempotency = <String, (String, String, String?)>{};

  Map<String, Object?> _create(Map<String, Object?> b, [String? key]) {
    if (key != null) {
      final hash = jsonEncode(b);
      final seen = _idempotency['$viewerId|$key'];
      if (seen != null) {
        if (seen.$2 != hash) {
          throw _ApiFailure.validation([_field('Idempotency-Key', 'CONFLICT')]);
        }
        if (seen.$3 != null) return _detail(flights[seen.$3]!);
      }
      _idempotency['$viewerId|$key'] = (viewerId, hash, null);
    }
    final now = _now();
    final fields = <Map<String, Object?>>[];
    final tee = _date(b['teeTime']);
    final deadline = _date(b['recruitDeadline']);
    final audience = b['audience'];
    final capacity = b['capacity'];
    final minPlayers = b['minPlayers'];
    final companions = b['companionsCount'] ?? 0;
    final purpose = b['purpose'];
    final description = b['description'];

    if (b['courseId'] is! String) fields.add(_field('courseId', 'REQUIRED'));
    if (tee == null) {
      fields.add(_field('teeTime', 'INVALID'));
    } else if (tee.isBefore(now.add(Duration(hours: minLeadTimeHours)))) {
      fields.add(_field('teeTime', 'TOO_SOON'));
    }
    if (audience != 'single_join' && audience != 'full_group') {
      fields.add(_field('audience', 'INVALID'));
    }
    if (capacity is! int || capacity < 2) {
      fields.add(_field('capacity', 'INVALID'));
    }
    if (minPlayers is! int ||
        minPlayers < 2 ||
        (capacity is int && minPlayers > capacity)) {
      fields.add(_field('minPlayers', 'INVALID'));
    }
    if (companions is! int ||
        companions < 0 ||
        (audience != 'full_group' && companions > 0) ||
        (capacity is int && companions >= capacity)) {
      fields.add(_field('companionsCount', 'INVALID'));
    }
    if (deadline == null) {
      fields.add(_field('recruitDeadline', 'INVALID'));
    } else if (tee != null && !deadline.isBefore(tee)) {
      fields.add(_field('recruitDeadline', 'INVALID'));
    } else if (!deadline.isAfter(now)) {
      fields.add(_field('recruitDeadline', 'TOO_SOON'));
    }
    if (!purposes.any((p) => p['code'] == purpose)) {
      fields.add(_field('purpose', 'INVALID'));
    }
    if (description is String && description.length > 500) {
      fields.add(_field('description', 'MAX'));
    }
    if (fields.isNotEmpty) throw _ApiFailure.validation(fields);

    final c = courses[b['courseId']];
    if (c == null) throw _ApiFailure(404, 'NOT_FOUND');
    if (c.operatingStatus == 'closed') {
      throw _ApiFailure(409, 'COURSE_UNAVAILABLE');
    }

    if (!purposes.any((p) => p['code'] == purpose)) {
      throw _ApiFailure.validation([_field('purpose', 'INVALID')]);
    }
    if ((minPlayers! as int) < c.minPlayers ||
        (capacity! as int) > c.maxPlayers) {
      throw _ApiFailure(422, 'OUT_OF_COURSE_LIMITS');
    }

    final f = seedFlight(
      hostUser: users[viewerId] ?? FakeUser(id: viewerId, displayName: 'Me'),
      at: c,
      audience: audience! as String,
      capacity: capacity as int,
      minPlayers: minPlayers as int,
      companions: companions as int,
      purpose: purpose! as String,
      description: description as String?,
    );
    f
      ..teeTime = tee!
      ..recruitDeadline = deadline!;
    // The API always creates Flights in `recruiting`, even a full group.
    if (key != null) {
      _idempotency['$viewerId|$key'] = (viewerId, jsonEncode(b), f.id);
    }
    return _detail(f);
  }

  Map<String, Object?> _update(FakeFlight f, Map<String, Object?> b) {
    if (b.length < 2) {
      throw _ApiFailure.validation([_field('body', 'MIN_PROPERTIES')]);
    }
    if (b['rowVersion'] is! int) {
      throw _ApiFailure.validation([_field('rowVersion', 'REQUIRED')]);
    }
    _requireHost(f);
    if (f.status != 'recruiting' && f.status != 'ready') {
      throw _ApiFailure(409, 'INVALID_STATE');
    }
    if (b['rowVersion'] != f.rowVersion) {
      throw _ApiFailure(409, 'STALE_VERSION');
    }
    final now = _now();
    final courseId = (b['courseId'] as String?) ?? f.courseId;
    final tee = b.containsKey('teeTime') ? _date(b['teeTime']) : f.teeTime;
    final capacity = (b['capacity'] as int?) ?? f.capacity;
    final minPlayers = (b['minPlayers'] as int?) ?? f.minPlayers;
    final companions = (b['companionsCount'] as int?) ?? f.companions;
    final deadline = b.containsKey('recruitDeadline')
        ? _date(b['recruitDeadline'])
        : f.recruitDeadline;
    final accepted = _acceptedCount(f);

    if (courseId != f.courseId) {
      final c = courses[courseId];
      if (c == null) throw _ApiFailure(404, 'NOT_FOUND');
      if (c.operatingStatus == 'closed') {
        throw _ApiFailure(409, 'COURSE_UNAVAILABLE');
      }
    }
    if (tee == null) {
      throw _ApiFailure.validation([_field('teeTime', 'INVALID')]);
    }
    if (b.containsKey('teeTime') &&
        tee.isBefore(now.add(Duration(hours: minLeadTimeHours)))) {
      throw _ApiFailure.validation([_field('teeTime', 'TOO_SOON')]);
    }
    if (capacity < accepted + companions) {
      // Same code as the API: fewer seats than the people already in.
      throw _ApiFailure.validation([_field('capacity', 'MIN')]);
    }
    if (minPlayers < 2 || minPlayers > capacity) {
      throw _ApiFailure.validation([_field('minPlayers', 'INVALID')]);
    }
    final limits = courses[courseId]!;
    if (minPlayers < limits.minPlayers || capacity > limits.maxPlayers) {
      throw _ApiFailure(422, 'OUT_OF_COURSE_LIMITS');
    }
    if (companions < 0 || (f.audience != 'full_group' && companions > 0)) {
      throw _ApiFailure.validation([_field('companionsCount', 'INVALID')]);
    }
    if (b.containsKey('purpose') &&
        !purposes.any((p) => p['code'] == b['purpose'])) {
      throw _ApiFailure.validation([_field('purpose', 'INVALID')]);
    }
    final description = b['description'];
    if (description is String && description.length > 500) {
      throw _ApiFailure.validation([_field('description', 'MAX')]);
    }
    if (deadline == null || !deadline.isBefore(tee)) {
      throw _ApiFailure.validation([_field('recruitDeadline', 'INVALID')]);
    }
    if (!deadline.isAfter(now)) {
      throw _ApiFailure.validation([_field('recruitDeadline', 'TOO_SOON')]);
    }

    final important =
        courseId != f.courseId ||
        _vnDate(tee) != _vnDate(f.teeTime) ||
        tee.difference(f.teeTime).inMinutes.abs() > importantChangeMinutes;
    f
      ..courseId = courseId
      ..teeTime = tee
      ..capacity = capacity
      ..minPlayers = minPlayers
      ..companions = companions
      ..recruitDeadline = deadline
      ..purpose = (b['purpose'] as String?) ?? f.purpose
      ..rowVersion += 1
      ..updatedAt = now;
    if (b.containsKey('description')) f.description = description as String?;
    f.status = accepted + companions >= minPlayers ? 'ready' : 'recruiting';
    if (important) {
      f.scheduleVersion += 1;
      _cancelCourseRequest(f);
    }
    return _detail(f);
  }

  Map<String, Object?> _closeRecruitment(FakeFlight f) {
    _requireHost(f);
    if (f.status != 'recruiting' && f.status != 'ready') {
      throw _ApiFailure(409, 'INVALID_STATE');
    }
    f.recruitingClosed = true;
    _declinePending(f);
    return _detail(f);
  }

  Map<String, Object?> _reopenRecruitment(FakeFlight f) {
    _requireHost(f);
    if (f.status != 'confirmed') throw _ApiFailure(409, 'INVALID_STATE');
    f
      ..status = 'recruiting'
      ..belowMinimum = false
      ..recruitingClosed = false;
    _cancelCourseRequest(f);
    return _detail(f);
  }

  Map<String, Object?> _cancel(FakeFlight f, Map<String, Object?> b) {
    final reason = b['reason'];
    if (reason is! String || reason.trim().isEmpty || reason.length > 300) {
      throw _ApiFailure.validation([_field('reason', 'REQUIRED')]);
    }
    _requireHost(f);
    // Cancelling twice (a double tap, a retry) returns the cancelled Flight, as the real API does.
    if (f.status == 'cancelled') return _detail(f);
    if (!const ['recruiting', 'ready', 'confirmed'].contains(f.status)) {
      throw _ApiFailure(409, 'INVALID_STATE');
    }
    f
      ..status = 'cancelled'
      ..belowMinimum = false
      ..cancelReason = reason.trim()
      ..cancelledAt = _now();
    _declinePending(f);
    _cancelCourseRequest(f);
    return _detail(f);
  }

  Map<String, Object?> _join(FakeFlight f, Map<String, Object?> b) {
    final message = b['message'];
    if (message is String && message.trim().length > 300) {
      throw _ApiFailure.validation([_field('message', 'MAX')]);
    }
    _visible(f);
    if (f.hostId == viewerId) throw _ApiFailure(409, 'HOST_CANNOT_JOIN');
    if ((f.status != 'recruiting' && f.status != 'ready') ||
        f.audience == 'full_group' ||
        f.recruitingClosed ||
        !f.recruitDeadline.isAfter(_now())) {
      throw _ApiFailure(409, 'RECRUITMENT_CLOSED');
    }
    if (_openSlots(f) <= 0) throw _ApiFailure(409, 'FLIGHT_FULL');
    if (f.members.any(
      (m) =>
          m.userId == viewerId &&
          (m.status == 'requested' || m.status == 'accepted'),
    )) {
      throw _ApiFailure(409, 'ALREADY_REQUESTED');
    }
    f.members.add(
      FakeMember(
        id: _uuid('m'),
        userId: viewerId,
        status: 'requested',
        isHost: false,
        requestedAt: _now(),
        message: message is String && message.trim().isNotEmpty
            ? message.trim()
            : null,
      ),
    );
    return _detail(f);
  }

  Map<String, Object?> _cancelJoin(FakeFlight f) {
    final m = f.members
        .where((m) => m.userId == viewerId && m.status == 'requested')
        .firstOrNull;
    if (m == null) throw _ApiFailure(409, 'INVALID_STATE');
    m.status = 'withdrawn';
    return _detail(f);
  }

  Map<String, Object?> _accept(FakeFlight f, String memberId) {
    _requireHost(f);
    final m = _member(f, memberId);
    if (m.status != 'requested') throw _ApiFailure(409, 'INVALID_STATE');
    if ((f.status != 'recruiting' && f.status != 'ready') ||
        f.recruitingClosed ||
        !f.recruitDeadline.isAfter(_now())) {
      throw _ApiFailure(409, 'RECRUITMENT_CLOSED');
    }
    final accepted = _acceptedCount(f);
    if (accepted + f.companions >= f.capacity) {
      throw _ApiFailure(409, 'FLIGHT_FULL');
    }
    m
      ..status = 'accepted'
      ..confirmedScheduleVersion = f.scheduleVersion;
    if (f.status == 'recruiting' &&
        accepted + 1 + f.companions >= f.minPlayers) {
      final confirmed = f.courseRequest?['status'] == 'confirmed';
      f.status = confirmed ? 'confirmed' : 'ready';
      if (confirmed) _declinePending(f);
    }
    return _detail(f);
  }

  Map<String, Object?> _decline(FakeFlight f, String memberId) {
    _requireHost(f);
    final m = _member(f, memberId);
    if (m.status != 'requested') throw _ApiFailure(409, 'INVALID_STATE');
    m.status = 'declined';
    return _detail(f);
  }

  Map<String, Object?> _withdraw(FakeFlight f, Map<String, Object?> b) {
    final reason = b['reason'];
    if (reason is String && reason.trim().length > 300) {
      throw _ApiFailure.validation([_field('reason', 'MAX')]);
    }
    if (f.hostId == viewerId) throw _ApiFailure(409, 'INVALID_STATE');
    if (!const ['recruiting', 'ready', 'confirmed'].contains(f.status)) {
      throw _ApiFailure(409, 'INVALID_STATE');
    }
    final m = f.members
        .where((m) => m.userId == viewerId && m.status == 'accepted')
        .firstOrNull;
    if (m == null) throw _ApiFailure(409, 'INVALID_STATE');
    m.status = 'withdrawn';
    f.lastWithdrawReason = reason is String ? reason : null;
    if (_acceptedCount(f) + f.companions < f.minPlayers) {
      if (f.status == 'ready') {
        f.status = 'recruiting';
      } else if (f.status == 'confirmed') {
        // PO decision 04/12/2026: stay confirmed and flag it so the host decides.
        f.belowMinimum = true;
      }
    }
    return _detail(f);
  }

  /// Mirrors `recordAttendance` (PR #42): host only, after the tee time, Flight `ready` or
  /// `confirmed`, or `completed` within 7 days of the first record; every accepted member listed.
  bool _canRecordAttendance(FakeFlight f) {
    final now = _now();
    if (!f.teeTime.isBefore(now)) return false;
    if (f.status == 'ready' || f.status == 'confirmed') return true;
    final first = f.attendanceRecordedAt;
    return f.status == 'completed' &&
        first != null &&
        now.difference(first) <= const Duration(days: 7);
  }

  Map<String, Object?> _attendance(FakeFlight f, Map<String, Object?> b) {
    _requireHost(f);
    if (!_canRecordAttendance(f)) throw _ApiFailure(409, 'INVALID_STATE');
    final items = (b['items'] as List? ?? const [])
        .cast<Map<String, Object?>>();
    final expected = {
      for (final m in f.members)
        if (const ['accepted', 'attended', 'no_show'].contains(m.status)) m.id,
    };
    final given = {for (final it in items) it['memberId'] as String};
    if (given.length != items.length ||
        !given.containsAll(expected) ||
        !expected.containsAll(given)) {
      throw _ApiFailure.validation([_field('items', 'MISMATCH')]);
    }
    for (final it in items) {
      f.members.firstWhere((m) => m.id == it['memberId']).status =
          it['status'] as String;
    }
    f.status = 'completed';
    f.attendanceRecordedAt ??= _now();
    f.attendanceRecordedBy = viewerId;
    return _detail(f);
  }

  /// `POST /reports`, `GET/POST /me/blocks`, `DELETE /me/blocks/{userId}` (PR #42).
  (int, Object?)? _moderation(
    String method,
    List<String> seg,
    Map<String, Object?> body,
  ) {
    if (seg.isNotEmpty && seg.last == 'reports' && method == 'POST') {
      final reason = (body['reason'] as String? ?? '').trim();
      if (reason.isEmpty || reason.length > 500) {
        throw _ApiFailure.validation([_field('reason', 'INVALID_LENGTH')]);
      }
      if (body['targetId'] == viewerId) {
        throw _ApiFailure.validation([_field('targetId', 'SELF_REPORT')]);
      }
      reports.add(body);
      return (
        201,
        {
          'id': _uuid('rp'),
          'targetType': body['targetType'],
          'targetId': body['targetId'],
          'reason': reason,
          'status': 'open',
          'createdAt': _iso(_now()),
        },
      );
    }
    final b = seg.indexOf('blocks');
    if (b < 1 || seg[b - 1] != 'me') return null;
    if (seg.length == b + 1 && method == 'GET') {
      final mine = blocks.where((p) => p.$1 == viewerId).toList();
      return (
        200,
        {
          'page': 1,
          'pageSize': 100,
          'total': mine.length,
          'items': [
            for (final p in mine)
              {
                'userId': p.$2,
                'displayName': users[p.$2]?.displayName ?? '?',
                'avatarUrl': null,
                'createdAt': _iso(blockedAt[p] ?? _now()),
              },
          ],
        },
      );
    }
    if (seg.length == b + 1 && method == 'POST') {
      final id = body['userId'] as String;
      if (id == viewerId) {
        throw _ApiFailure.validation([_field('userId', 'SELF_BLOCK')]);
      }
      blocks.add((viewerId, id));
      blockedAt[(viewerId, id)] = _now();
      // `blockUser` answers 200 (contract and SE1's controller), unlike `createReport` (201).
      return (
        200,
        {
          'userId': id,
          'displayName': users[id]?.displayName ?? '?',
          'avatarUrl': null,
          'createdAt': _iso(_now()),
        },
      );
    }
    if (seg.length == b + 2 && method == 'DELETE') {
      blocks.remove((viewerId, seg[b + 1]));
      return (204, null);
    }
    return null;
  }

  // ------------------------------------------------------- course requests

  /// Mirrors `sendCourseRequest` in SE1's course-requests service.
  Map<String, Object?> _sendCourseRequest(
    FakeFlight f,
    Map<String, Object?> b,
  ) {
    final fields = <Map<String, Object?>>[
      if (b['hostPhoneConsent'] != true) _field('hostPhoneConsent', 'REQUIRED'),
      if (b['note'] is String && (b['note']! as String).trim().length > 300)
        _field('note', 'INVALID_LENGTH'),
    ];
    if (fields.isNotEmpty) throw _ApiFailure.validation(fields);
    _requireHost(f);
    if (f.status != 'recruiting' && f.status != 'ready') {
      throw _ApiFailure(409, 'INVALID_STATE');
    }
    if (courses[f.courseId]!.operatingStatus == 'closed') {
      throw _ApiFailure(409, 'COURSE_UNAVAILABLE');
    }
    if (_activeCourseRequest(f)) throw _ApiFailure(409, 'INVALID_STATE');
    final note = b['note'];
    f.courseRequest = {
      'id': _uuid('r'),
      'status': 'pending',
      'requestedTeeTime': _iso(f.teeTime),
      'proposedTeeTime': null,
      'playerCount': _acceptedCount(f) + f.companions,
      'partnerNote': null,
      'respondedAt': null,
      'confirmedVia': null,
    };
    f.lastCourseRequestNote = note is String && note.trim().isNotEmpty
        ? note.trim()
        : null;
    return _detail(f);
  }

  Map<String, Object?> _acceptProposal(FakeFlight f) {
    _requireHost(f);
    if (f.status != 'recruiting' && f.status != 'ready') {
      throw _ApiFailure(409, 'INVALID_STATE');
    }
    final cr = f.courseRequest;
    if (cr == null || cr['status'] != 'change_requested') {
      throw _ApiFailure(409, 'INVALID_STATE');
    }
    f
      ..teeTime = DateTime.parse(cr['proposedTeeTime']! as String)
      ..scheduleVersion += 1
      ..rowVersion += 1;
    if (_acceptedCount(f) + f.companions >= f.minPlayers) {
      f.status = 'confirmed';
    }
    f.courseRequest = {...cr, 'status': 'confirmed', 'confirmedVia': 'partner'};
    return _detail(f);
  }

  Map<String, Object?> _declineProposal(FakeFlight f) {
    _requireHost(f);
    final cr = f.courseRequest;
    if (cr == null || cr['status'] != 'change_requested') {
      throw _ApiFailure(409, 'INVALID_STATE');
    }
    f.courseRequest = {...cr, 'status': 'cancelled'};
    return _detail(f);
  }

  /// The course's side, for tests: sets the request as a partner or admin would have.
  void respondCourseRequest(
    FakeFlight f,
    String status, {
    DateTime? proposedTeeTime,
    String? partnerNote,
    String? confirmedVia,
  }) {
    final cr = f.courseRequest ?? {'requestedTeeTime': _iso(f.teeTime)};
    f.courseRequest = {
      'id': cr['id'] ?? _uuid('r'),
      'status': status,
      'requestedTeeTime': cr['requestedTeeTime'],
      'proposedTeeTime': proposedTeeTime == null ? null : _iso(proposedTeeTime),
      'playerCount': _acceptedCount(f) + f.companions,
      'partnerNote': partnerNote,
      'respondedAt': status == 'pending' ? null : _iso(_now()),
      'confirmedVia': status == 'confirmed'
          ? (confirmedVia ?? 'partner')
          : null,
    };
    if (status == 'confirmed' &&
        (f.status == 'recruiting' || f.status == 'ready') &&
        _acceptedCount(f) + f.companions >= f.minPlayers) {
      f.status = 'confirmed';
    }
  }

  bool _activeCourseRequest(FakeFlight f) => const [
    'pending',
    'change_requested',
    'confirmed',
  ].contains(f.courseRequest?['status']);

  // ---------------------------------------------------------------- helpers

  void _requireHost(FakeFlight f) {
    if (f.hostId != viewerId) throw _ApiFailure(403, 'FORBIDDEN');
  }

  FakeMember _member(FakeFlight f, String memberId) {
    final m = f.members.where((m) => m.id == memberId).firstOrNull;
    if (m == null) throw _ApiFailure(404, 'NOT_FOUND');
    return m;
  }

  void _declinePending(FakeFlight f) {
    for (final m in f.members.where((m) => m.status == 'requested')) {
      m.status = 'declined';
    }
  }

  void _cancelCourseRequest(FakeFlight f) {
    final cr = f.courseRequest;
    if (cr != null &&
        const [
          'pending',
          'change_requested',
          'confirmed',
        ].contains(cr['status'])) {
      f.courseRequest = {...cr, 'status': 'cancelled'};
    }
  }

  int _acceptedCount(FakeFlight f) => f.members
      .where(
        (m) => const ['accepted', 'attended', 'no_show'].contains(m.status),
      )
      .length;

  int _openSlots(FakeFlight f) {
    final n = f.capacity - _acceptedCount(f) - f.companions;
    return n < 0 ? 0 : n;
  }

  String _viewerRole(FakeFlight f) {
    if (f.hostId == viewerId) return 'host';
    final s = _viewerMember(f)?.status;
    if (s == 'accepted' || s == 'attended' || s == 'no_show') return 'member';
    if (s == 'requested') return 'requested';
    return 'none';
  }

  FakeMember? _viewerMember(FakeFlight f) =>
      f.members.where((m) => m.userId == viewerId).lastOrNull;

  Map<String, Object?> _summary(FakeFlight f) {
    final c = courses[f.courseId]!;
    final h = users[f.hostId]!;
    return {
      'id': f.id,
      'course': {
        'id': c.id,
        'name': c.name,
        'area': {'id': c.areaId, 'name': c.areaName, 'city': c.city},
      },
      'teeTime': _iso(f.teeTime),
      'audience': f.audience,
      'capacity': f.capacity,
      'minPlayers': f.minPlayers,
      'companionsCount': f.companions,
      'acceptedCount': _acceptedCount(f),
      'openSlots': _openSlots(f),
      'status': f.status,
      'belowMinimum': f.belowMinimum,
      'recruitDeadline': _iso(f.recruitDeadline),
      'host': _userBrief(h),
      'courseRequestStatus': f.courseRequest?['status'],
      'viewerRole': _viewerRole(f),
    };
  }

  Map<String, Object?> _detail(FakeFlight f) {
    final summary = _summary(f);
    final role = summary['viewerRole']! as String;
    final isHost = role == 'host';
    final official = isHost || role == 'member';
    final pending = f.members.where((m) => m.status == 'requested').length;
    final visible = f.members.where(
      (m) => isHost
          ? m.status != 'declined' && m.status != 'withdrawn'
          : const ['accepted', 'attended', 'no_show'].contains(m.status),
    );
    final viewer = _viewerMember(f);
    return {
      ...summary,
      'purpose': f.purpose,
      'description': f.description,
      'rowVersion': f.rowVersion,
      'scheduleVersion': f.scheduleVersion,
      'members': [
        for (final m in visible)
          () {
            final u = users[m.userId]!;
            String? phone;
            String? hidden;
            if (m.status == 'requested' && m.userId != viewerId) {
              // BR-10: phones are shared only between the host and accepted members.
              hidden = 'not_member';
            } else if (!official) {
              hidden = 'not_member';
            } else if (!u.phoneConsented && m.userId != viewerId) {
              hidden = 'not_consented';
            } else {
              phone = u.phone;
            }
            return {
              'id': m.id,
              'user': _userBrief(u),
              'handicap': u.handicap,
              'status': m.status,
              'isHost': m.isHost,
              'requestedAt': _iso(m.requestedAt),
              'message': isHost ? m.message : null,
              'phone': phone,
              'phoneHiddenReason': hidden,
              'needsReconfirm': false,
            };
          }(),
      ],
      'pendingRequestCount': isHost ? pending : 0,
      'courseRequest': f.courseRequest,
      'cancelReason': f.cancelReason,
      'cancelledAt': f.cancelledAt == null ? null : _iso(f.cancelledAt!),
      'viewer': {
        'role': role,
        'memberId': viewer?.id,
        'memberStatus': viewer?.status,
        'needsReconfirm': false,
      },
      'allowedActions': _allowedActions(f, role, pending),
      'attendanceRecordedBy': f.attendanceRecordedBy == null
          ? null
          : _userBrief(users[f.attendanceRecordedBy]!),
      'attendanceRecordedAt': f.attendanceRecordedAt == null
          ? null
          : _iso(f.attendanceRecordedAt!),
      'createdAt': _iso(f.createdAt),
      'updatedAt': _iso(f.updatedAt ?? f.createdAt),
    };
  }

  /// Same rules as `computeAllowedActions` in SE1's flights service.
  List<String> _allowedActions(FakeFlight f, String role, int pending) {
    final recruitingState = f.status == 'recruiting' || f.status == 'ready';
    final recruitingOpen =
        recruitingState &&
        !f.recruitingClosed &&
        f.recruitDeadline.isAfter(_now());
    final live = recruitingState || f.status == 'confirmed';
    final open = _openSlots(f);
    return [
      if (role == 'host') ...[
        if (recruitingState) 'edit',
        if (recruitingState && !f.recruitingClosed) 'close_recruitment',
        if (f.status == 'confirmed') 'reopen_recruitment',
        if (live) 'cancel_flight',
        if (recruitingOpen && open > 0 && pending > 0) 'accept_member',
        if (recruitingState && pending > 0) 'decline_member',
        if (recruitingState && !_activeCourseRequest(f)) 'send_course_request',
        if (recruitingState && f.courseRequest?['status'] == 'change_requested')
          'respond_course_proposal',
        if (_canRecordAttendance(f)) 'record_attendance',
      ] else if (role == 'member') ...[
        if (live) 'withdraw',
      ] else if (role == 'requested') ...[
        if (recruitingState) 'cancel_join_request',
      ] else ...[
        if (recruitingOpen && open > 0 && f.audience != 'full_group')
          'request_join',
      ],
    ];
  }

  Map<String, Object?> _userBrief(FakeUser u) => {
    'id': u.id,
    'displayName': u.displayName,
    'avatarUrl': null,
  };

  static Map<String, Object?> _field(String field, String code) => {
    'field': field,
    'code': code,
    'message': '$field $code',
  };

  static (int, Object?) _error(int status, String code) =>
      (status, {'code': code, 'message': code, 'details': null});

  static DateTime? _date(Object? v) =>
      v is String ? DateTime.tryParse(v) : null;

  static bool _isUuid(String v) => RegExp(
    r'^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$',
    caseSensitive: false,
  ).hasMatch(v);

  /// The API returns times in Vietnam time (`+07:00`).
  static String _iso(DateTime d) {
    final vn = d.toUtc().add(const Duration(hours: 7));
    String p(int n) => n.toString().padLeft(2, '0');
    return '${vn.year}-${p(vn.month)}-${p(vn.day)}T${p(vn.hour)}:${p(vn.minute)}:${p(vn.second)}+07:00';
  }

  static String _vnDate(DateTime d) => _iso(d).substring(0, 10);
}

class FakeUser {
  const FakeUser({
    required this.id,
    required this.displayName,
    this.phone = '+84900000199',
    this.handicap,
    this.phoneConsented = true,
  });

  final String id;
  final String displayName;
  final String phone;
  final num? handicap;
  final bool phoneConsented;
}

class FakeCourse {
  const FakeCourse({
    required this.id,
    required this.name,
    this.areaId = '00000000-0000-4000-8000-0000000000e1',
    this.areaName = 'Tân Bình',
    this.city = 'TP. Hồ Chí Minh',
    this.operatingStatus = 'active',
    this.minPlayers = 2,
    this.maxPlayers = 4,
  });

  final String id;
  final String name;
  final String areaId;
  final String areaName;
  final String city;
  final String operatingStatus;

  /// Players allowed by the course for any audience (the API reads them per audience).
  final int minPlayers;
  final int maxPlayers;
}

class FakeMember {
  FakeMember({
    required this.id,
    required this.userId,
    required this.status,
    required this.isHost,
    required this.requestedAt,
    this.message,
  });

  final String id;
  final String userId;
  String status;
  final bool isHost;
  final DateTime requestedAt;
  final String? message;
  int? confirmedScheduleVersion;
}

class FakeFlight {
  FakeFlight({
    required this.id,
    required this.courseId,
    required this.hostId,
    required this.teeTime,
    required this.recruitDeadline,
    required this.audience,
    required this.capacity,
    required this.minPlayers,
    required this.companions,
    required this.status,
    required this.purpose,
    required this.createdAt,
    this.description,
  });

  final String id;
  String courseId;
  final String hostId;
  DateTime teeTime;
  DateTime recruitDeadline;
  final String audience;
  int capacity;
  int minPlayers;
  int companions;
  String status;
  bool recruitingClosed = false;
  bool belowMinimum = false;
  String purpose;
  String? description;
  int rowVersion = 1;
  int scheduleVersion = 1;
  final List<FakeMember> members = [];
  Map<String, Object?>? courseRequest;

  /// Note sent with the last course request (the Flight details do not return it).
  String? lastCourseRequestNote;
  String? cancelReason;
  DateTime? cancelledAt;

  /// Reason sent with the last `withdraw`.
  String? lastWithdrawReason;
  String? attendanceRecordedBy;
  DateTime? attendanceRecordedAt;
  final DateTime createdAt;
  DateTime? updatedAt;
}

class _Failure {
  _Failure(this.method, this.pathPart, this.status, this.code);
  final String method;
  final String pathPart;
  final int status;
  final String code;
}

class _ApiFailure implements Exception {
  _ApiFailure(int status, String code)
    : response = FakeFlightApi._error(status, code);
  _ApiFailure.validation(List<Map<String, Object?>> fields)
    : response = (
        422,
        {
          'code': 'VALIDATION_FAILED',
          'message': 'VALIDATION_FAILED',
          'details': {'fields': fields},
        },
      );
  final (int, Object?) response;
}
