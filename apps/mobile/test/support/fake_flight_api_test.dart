import 'package:dio/dio.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:flygolf/api/api_client.dart';
import 'package:flygolf/api/api_error.dart';
import 'package:flygolf/api/generated/fly_golf_api.dart';
import 'package:flygolf/api/token_store.dart';
import 'package:flygolf/storage/key_value_store.dart';

import 'fake_adapter.dart';
import 'fake_flight_api.dart';

final now = DateTime.utc(2026, 12, 12, 3); // 10:00 in Vietnam

({FakeFlightApi server, ApiClient client}) make() {
  final server = FakeFlightApi(now: () => now);
  final client = ApiClient(
    baseUrl: 'http://api.test/api/v1',
    store: TokenStore(MemoryKeyValueStore()),
    adapter: FakeAdapter(server.handle),
  );
  return (server: server, client: client);
}

Future<ApiError> failure(Future<Object?> f) async {
  try {
    await f;
  } on ApiError catch (e) {
    return e;
  }
  fail('expected an ApiError');
}

Uuid id(String v) => Uuid(v);

void main() {
  late FakeFlightApi server;
  late ApiClient client;
  Future<T> call<T>(Future<T> Function(FlyGolfApi api) r) => client.call(r);

  setUp(() {
    final m = make();
    server = m.server;
    client = m.client;
  });

  CreateFlightInput input({
    String? courseId,
    Duration teeIn = const Duration(days: 1),
    Duration deadlineIn = const Duration(hours: 12),
    CreateFlightInputAudience audience = CreateFlightInputAudience.singleJoin,
    int capacity = 4,
    int minPlayers = 2,
    int companions = 0,
    String purpose = 'social',
  }) => CreateFlightInput(
    courseId: id(courseId ?? FakeFlightApi.course.id),
    teeTime: DateTime2(now.add(teeIn)),
    audience: audience,
    capacity: capacity,
    minPlayers: minPlayers,
    companionsCount: companions,
    recruitDeadline: DateTime2(now.add(deadlineIn)),
    purpose: FlightPurpose(purpose),
  );

  group('reference data', () {
    test('purposes and flight rules parse into the generated models', () async {
      final p = await call((a) => a.flights.listFlightPurposes());
      expect(p.items.map((e) => e.code.value), [
        'social',
        'practice',
        'competitive',
      ]);
      final r = await call((a) => a.flights.getFlightRules());
      expect(r.minLeadTimeHours, 2);
      expect(r.defaultRecruitDeadlineHoursBefore, 12);
    });
  });

  group('list', () {
    test(
      'only open, public, future Flights, sorted by tee time, paged',
      () async {
        final later = server.seedFlight(teeIn: const Duration(days: 3));
        final sooner = server.seedFlight(teeIn: const Duration(days: 1));
        server
          ..seedFlight(audience: 'full_group', companions: 2)
          ..seedFlight(recruitingClosed: true)
          ..seedFlight(status: 'confirmed')
          ..seedFlight(status: 'cancelled')
          ..seedFlight(
            teeIn: const Duration(days: 2),
            deadlineIn: Duration.zero,
          )
          ..seedFlight(
            capacity: 2,
            members: const [(FakeFlightApi.golfer, 'accepted')],
            status: 'ready',
          );

        final all = await call((a) => a.flights.listFlights());
        expect(all.total, 2);
        expect(all.items.map((f) => f.id.value), [sooner.id, later.id]);

        final page2 = await call(
          (a) => a.flights.listFlights(page: 2, pageSize: 1),
        );
        expect(page2.items.single.id.value, later.id);

        final withFull = await call(
          (a) => a.flights.listFlights(hasOpenSlots: false),
        );
        expect(withFull.total, 3);
      },
    );

    test(
      'date filter uses the Vietnam day; course filter; bad date is 422',
      () async {
        // 12/12 03:00Z + 14h = 17:00Z, which is already 13/12 in Vietnam.
        final f = server.seedFlight(teeIn: const Duration(hours: 14));
        server.seedFlight(at: FakeFlightApi.closedCourse);
        final d = await call((a) => a.flights.listFlights(date: '2026-12-13'));
        expect(d.items.map((x) => x.id.value), [f.id]);
        final c = await call(
          (a) => a.flights.listFlights(
            courseId: id(FakeFlightApi.closedCourse.id),
          ),
        );
        expect(c.total, 1);
        final e = await failure(
          call((a) => a.flights.listFlights(date: '13/12')),
        );
        expect(e.status, 422);
        expect(e.fieldError('date')?.code, 'INVALID');
      },
    );
  });

  group('create', () {
    test('creates a recruiting Flight hosted by the viewer', () async {
      server.viewerId = FakeFlightApi.host.id;
      final f = await call((a) => a.flights.createFlight(body: input()));
      expect(f.status, FlightStatus.recruiting);
      expect(f.viewerRole, FlightViewerRole.host);
      expect(f.acceptedCount, 1);
      expect(f.openSlots, 3);
      expect(f.allowedActions, [
        FlightAction.edit,
        FlightAction.closeRecruitment,
        FlightAction.cancelFlight,
        FlightAction.sendCourseRequest,
      ]);
      expect(server.flights, contains(f.id.value));
    });

    test('a full group starts recruiting too, as the API does', () async {
      final f = await call(
        (a) => a.flights.createFlight(
          body: input(
            audience: CreateFlightInputAudience.fullGroup,
            companions: 3,
          ),
        ),
      );
      expect(f.status, FlightStatus.recruiting);
      expect(f.openSlots, 0);
    });

    test(
      'course limits: 422 OUT_OF_COURSE_LIMITS on create and edit',
      () async {
        var e = await failure(
          call((a) => a.flights.createFlight(body: input(capacity: 5))),
        );
        expect((e.status, e.code), (422, 'OUT_OF_COURSE_LIMITS'));
        final f = server.seedFlight(
          members: const [(FakeFlightApi.golfer, 'accepted')],
        );
        server.viewerId = FakeFlightApi.host.id;
        e = await failure(
          call(
            (a) => a.flights.updateFlight(
              flightId: id(f.id),
              body: const UpdateFlightInput(rowVersion: 1, capacity: 5),
            ),
          ),
        );
        expect(e.code, 'OUT_OF_COURSE_LIMITS');
        e = await failure(
          call(
            (a) => a.flights.updateFlight(
              flightId: id(f.id),
              body: const UpdateFlightInput(rowVersion: 1, capacity: 1),
            ),
          ),
        );
        expect(e.fieldError('capacity')?.code, 'MIN');
      },
    );

    test(
      'Idempotency-Key: same key and body returns the same Flight',
      () async {
        final a = await call(
          (x) => x.flights.createFlight(body: input(), idempotencyKey: 'k1'),
        );
        final b = await call(
          (x) => x.flights.createFlight(body: input(), idempotencyKey: 'k1'),
        );
        expect(b.id.value, a.id.value);
        expect(server.flights, hasLength(1));
        final e = await failure(
          call(
            (x) => x.flights.createFlight(
              body: input(capacity: 3),
              idempotencyKey: 'k1',
            ),
          ),
        );
        expect(e.fieldError('Idempotency-Key')?.code, 'CONFLICT');
        await call(
          (x) => x.flights.createFlight(body: input(), idempotencyKey: 'k2'),
        );
        expect(server.flights, hasLength(2));
      },
    );

    test(
      'validation: too soon, deadline after tee, min > capacity, bad purpose',
      () async {
        final e = await failure(
          call(
            (a) => a.flights.createFlight(
              body: input(
                teeIn: const Duration(hours: 1),
                deadlineIn: const Duration(hours: 2),
                minPlayers: 5,
                purpose: 'party',
              ),
            ),
          ),
        );
        expect(e.status, 422);
        expect(e.code, 'VALIDATION_FAILED');
        expect(e.fieldError('teeTime')?.code, 'TOO_SOON');
        expect(e.fieldError('recruitDeadline')?.code, 'INVALID');
        expect(e.fieldError('minPlayers')?.code, 'INVALID');
        expect(e.fieldError('purpose')?.code, 'INVALID');
      },
    );

    test(
      'closed course is 409 COURSE_UNAVAILABLE; unknown course is 404',
      () async {
        var e = await failure(
          call(
            (a) => a.flights.createFlight(
              body: input(courseId: FakeFlightApi.closedCourse.id),
            ),
          ),
        );
        expect((e.status, e.code), (409, 'COURSE_UNAVAILABLE'));
        e = await failure(
          call(
            (a) => a.flights.createFlight(
              body: input(courseId: '00000000-0000-4000-8000-00000000dead'),
            ),
          ),
        );
        expect((e.status, e.code), (404, 'NOT_FOUND'));
      },
    );
  });

  group('join and member decisions', () {
    test('golfer requests, host accepts, Flight becomes ready', () async {
      final f = server.seedFlight(minPlayers: 2);
      var d = await call((a) => a.flights.getFlight(flightId: id(f.id)));
      expect(d.viewerRole, FlightViewerRole.none);
      expect(d.allowedActions, [FlightAction.requestJoin]);

      d = await call(
        (a) => a.flights.requestJoin(
          flightId: id(f.id),
          body: const RequestJoinRequest(message: ' Cho mình vào nhé '),
        ),
      );
      expect(d.viewerRole, FlightViewerRole.requested);
      expect(d.viewer.memberStatus, MemberStatus.requested);
      expect(d.allowedActions, [FlightAction.cancelJoinRequest]);
      // Non-hosts do not see pending requests.
      expect(d.members.map((m) => m.status), [MemberStatus.accepted]);
      final memberId = d.viewer.memberId!;

      server.viewerId = FakeFlightApi.host.id;
      d = await call((a) => a.flights.getFlight(flightId: id(f.id)));
      expect(d.pendingRequestCount, 1);
      expect(d.members.last.message, 'Cho mình vào nhé');
      expect(d.allowedActions, contains(FlightAction.acceptMember));
      d = await call(
        (a) => a.flights.acceptMember(flightId: id(f.id), memberId: memberId),
      );
      expect(d.status, FlightStatus.ready);
      expect(d.acceptedCount, 2);
      expect(d.pendingRequestCount, 0);

      server.viewerId = FakeFlightApi.golfer.id;
      d = await call((a) => a.flights.getFlight(flightId: id(f.id)));
      expect(d.viewerRole, FlightViewerRole.member);
      expect(d.allowedActions, [FlightAction.withdraw]);
      // Accepted members see each other's phones (BR-10).
      expect(d.members.map((m) => m.phone), [
        FakeFlightApi.host.phone,
        FakeFlightApi.golfer.phone,
      ]);
    });

    test('join errors: host, duplicate, closed, full, full group', () async {
      final f = server.seedFlight(capacity: 2);
      await call((a) => a.flights.requestJoin(flightId: id(f.id)));
      var e = await failure(
        call((a) => a.flights.requestJoin(flightId: id(f.id))),
      );
      expect((e.status, e.code), (409, 'ALREADY_REQUESTED'));

      server.viewerId = FakeFlightApi.host.id;
      e = await failure(call((a) => a.flights.requestJoin(flightId: id(f.id))));
      expect(e.code, 'HOST_CANNOT_JOIN');

      server.viewerId = FakeFlightApi.otherGolfer.id;
      final closed = server.seedFlight(recruitingClosed: true);
      e = await failure(
        call((a) => a.flights.requestJoin(flightId: id(closed.id))),
      );
      expect(e.code, 'RECRUITMENT_CLOSED');
      final group = server.seedFlight(audience: 'full_group', companions: 1);
      e = await failure(
        call((a) => a.flights.requestJoin(flightId: id(group.id))),
      );
      expect(e.code, 'RECRUITMENT_CLOSED');
      final full = server.seedFlight(
        capacity: 2,
        members: const [(FakeFlightApi.golfer, 'accepted')],
        status: 'ready',
      );
      e = await failure(
        call((a) => a.flights.requestJoin(flightId: id(full.id))),
      );
      expect(e.code, 'FLIGHT_FULL');
    });

    test('cancel own request; decline; only the host decides (403)', () async {
      final f = server.seedFlight(
        members: const [(FakeFlightApi.otherGolfer, 'requested')],
      );
      final pendingId = f.members.last.id;
      var d = await call((a) => a.flights.requestJoin(flightId: id(f.id)));
      d = await call((a) => a.flights.cancelJoinRequest(flightId: id(f.id)));
      expect(d.viewerRole, FlightViewerRole.none);
      var e = await failure(
        call((a) => a.flights.cancelJoinRequest(flightId: id(f.id))),
      );
      expect(e.code, 'INVALID_STATE');

      e = await failure(
        call(
          (a) => a.flights.declineMember(
            flightId: id(f.id),
            memberId: id(pendingId),
          ),
        ),
      );
      expect((e.status, e.code), (403, 'FORBIDDEN'));

      server.viewerId = FakeFlightApi.host.id;
      d = await call(
        (a) => a.flights.declineMember(
          flightId: id(f.id),
          memberId: id(pendingId),
        ),
      );
      expect(d.pendingRequestCount, 0);
      expect(d.members, hasLength(1));
      e = await failure(
        call(
          (a) => a.flights.acceptMember(
            flightId: id(f.id),
            memberId: id(pendingId),
          ),
        ),
      );
      expect(e.code, 'INVALID_STATE');
    });

    test(
      'accepting when the course already confirmed makes the Flight confirmed',
      () async {
        final f = server.seedFlight(
          minPlayers: 3,
          courseRequestStatus: 'confirmed',
          members: const [
            (FakeFlightApi.golfer, 'accepted'),
            (FakeFlightApi.otherGolfer, 'requested'),
          ],
        );
        server.viewerId = FakeFlightApi.host.id;
        final d = await call(
          (a) => a.flights.acceptMember(
            flightId: id(f.id),
            memberId: id(f.members.last.id),
          ),
        );
        expect(d.status, FlightStatus.confirmed);
        expect(d.courseRequest?.status, CourseRequestStatus.confirmed);
      },
    );
  });

  group('blocks', () {
    test(
      'a block either way hides the Flight from list, detail and join',
      () async {
        final f = server.seedFlight();
        for (final pair in [
          (FakeFlightApi.golfer.id, FakeFlightApi.host.id),
          (FakeFlightApi.host.id, FakeFlightApi.golfer.id),
        ]) {
          server.blocks
            ..clear()
            ..add(pair);
          expect((await call((a) => a.flights.listFlights())).total, 0);
          for (final r in [
            () => call((a) => a.flights.getFlight(flightId: id(f.id))),
            () => call((a) => a.flights.requestJoin(flightId: id(f.id))),
          ]) {
            final e = await failure(r());
            expect((e.status, e.code), (404, 'NOT_FOUND'));
          }
        }
        server.blocks.clear();
        expect((await call((a) => a.flights.listFlights())).total, 1);
      },
    );

    test('the host still sees their own draft', () async {
      final f = server.seedFlight(status: 'draft');
      server.viewerId = FakeFlightApi.host.id;
      final d = await call((a) => a.flights.getFlight(flightId: id(f.id)));
      expect(d.status, FlightStatus.draft);
    });
  });

  group('phone visibility (BR-10)', () {
    test(
      'outsiders see no phones; members do not see a phone without consent',
      () async {
        final f = server.seedFlight(
          members: const [
            (FakeFlightApi.golfer, 'accepted'),
            (FakeFlightApi.otherGolfer, 'accepted'),
          ],
        );
        server.viewerId = '00000000-0000-4000-8000-0000000000ff';
        server.users[server.viewerId] = const FakeUser(
          id: '00000000-0000-4000-8000-0000000000ff',
          displayName: 'Outsider',
        );
        var d = await call((a) => a.flights.getFlight(flightId: id(f.id)));
        expect(d.members.every((m) => m.phone == null), isTrue);
        expect(d.members.map((m) => m.phoneHiddenReason).toSet(), {
          FlightMemberPhoneHiddenReason.notMember,
        });

        server.viewerId = FakeFlightApi.golfer.id;
        d = await call((a) => a.flights.getFlight(flightId: id(f.id)));
        final hung = d.members.firstWhere(
          (m) => m.user.id.value == FakeFlightApi.otherGolfer.id,
        );
        expect(hung.phone, isNull);
        expect(
          hung.phoneHiddenReason,
          FlightMemberPhoneHiddenReason.notConsented,
        );
      },
    );
  });

  group('host actions', () {
    test('edit with row version; stale version is 409; important change bumps schedule', () async {
      final f = server.seedFlight(courseRequestStatus: 'pending');
      server.viewerId = FakeFlightApi.host.id;
      var d = await call(
        (a) => a.flights.updateFlight(
          flightId: id(f.id),
          body: const UpdateFlightInput(rowVersion: 1, capacity: 3),
        ),
      );
      expect(d.rowVersion, 2);
      expect(d.scheduleVersion, 1);
      expect(d.capacity, 3);

      final e = await failure(
        call(
          (a) => a.flights.updateFlight(
            flightId: id(f.id),
            body: const UpdateFlightInput(rowVersion: 1, capacity: 4),
          ),
        ),
      );
      expect((e.status, e.code), (409, 'STALE_VERSION'));

      d = await call(
        (a) => a.flights.updateFlight(
          flightId: id(f.id),
          body: UpdateFlightInput(
            rowVersion: 2,
            teeTime: DateTime2(f.teeTime.add(const Duration(hours: 2))),
          ),
        ),
      );
      expect(d.scheduleVersion, 2);
      expect(d.courseRequest?.status, CourseRequestStatus.cancelled);
    });

    test('close recruitment declines pending requests and hides the Flight from the list', () async {
      final f = server.seedFlight(
        members: const [(FakeFlightApi.golfer, 'requested')],
      );
      server.viewerId = FakeFlightApi.host.id;
      final d = await call(
        (a) => a.flights.closeRecruitment(flightId: id(f.id)),
      );
      expect(d.pendingRequestCount, 0);
      expect(d.allowedActions, isNot(contains(FlightAction.closeRecruitment)));
      expect((await call((a) => a.flights.listFlights())).total, 0);
    });

    test('reopen only from confirmed; it cancels the course request', () async {
      final f = server.seedFlight(
        status: 'confirmed',
        courseRequestStatus: 'confirmed',
      );
      server.viewerId = FakeFlightApi.host.id;
      expect(
        (await call((a) => a.flights.getFlight(flightId: id(f.id))))
            .allowedActions,
        [FlightAction.reopenRecruitment, FlightAction.cancelFlight],
      );
      final d = await call(
        (a) => a.flights.reopenRecruitment(flightId: id(f.id)),
      );
      expect(d.status, FlightStatus.recruiting);
      expect(d.courseRequestStatus, CourseRequestStatus.cancelled);
      final e = await failure(
        call((a) => a.flights.reopenRecruitment(flightId: id(f.id))),
      );
      expect(e.code, 'INVALID_STATE');
    });

    test(
      'cancel needs a reason, records it, repeats safely, not after completion',
      () async {
        final f = server.seedFlight();
        server.viewerId = FakeFlightApi.host.id;
        var e = await failure(
          call(
            (a) => a.flights.cancelFlight(
              flightId: id(f.id),
              body: const CancelFlightRequest(reason: '  '),
            ),
          ),
        );
        expect(e.fieldError('reason')?.code, 'REQUIRED');
        final d = await call(
          (a) => a.flights.cancelFlight(
            flightId: id(f.id),
            body: const CancelFlightRequest(reason: 'Mưa lớn'),
          ),
        );
        expect(d.status, FlightStatus.cancelled);
        expect(d.cancelReason, 'Mưa lớn');
        expect(d.cancelledAt, isNotNull);
        expect(d.allowedActions, isEmpty);
        final again = await call(
          (a) => a.flights.cancelFlight(
            flightId: id(f.id),
            body: const CancelFlightRequest(reason: 'again'),
          ),
        );
        expect(again.cancelReason, 'Mưa lớn');
        final done = server.seedFlight(status: 'completed');
        e = await failure(
          call(
            (a) => a.flights.cancelFlight(
              flightId: id(done.id),
              body: const CancelFlightRequest(reason: 'late'),
            ),
          ),
        );
        expect(e.code, 'INVALID_STATE');
      },
    );
  });

  group('withdraw', () {
    test('ready drops back to recruiting below the minimum', () async {
      final f = server.seedFlight(
        status: 'ready',
        members: const [(FakeFlightApi.golfer, 'accepted')],
      );
      final d = await call(
        (a) => a.flights.withdrawFromFlight(
          flightId: id(f.id),
          body: const WithdrawFromFlightRequest(reason: 'Bận việc'),
        ),
      );
      expect(d.status, FlightStatus.recruiting);
      expect(d.viewerRole, FlightViewerRole.none);
    });

    test(
      'confirmed stays confirmed and sets belowMinimum; host cannot withdraw',
      () async {
        final f = server.seedFlight(
          status: 'confirmed',
          members: const [(FakeFlightApi.golfer, 'accepted')],
        );
        final d = await call(
          (a) => a.flights.withdrawFromFlight(flightId: id(f.id)),
        );
        expect(d.status, FlightStatus.confirmed);
        expect(d.belowMinimum, isTrue);

        server.viewerId = FakeFlightApi.host.id;
        final e = await failure(
          call((a) => a.flights.withdrawFromFlight(flightId: id(f.id))),
        );
        expect(e.code, 'INVALID_STATE');
      },
    );
  });

  group('test controls', () {
    test(
      'failNext: server error once, then works; offline maps to NETWORK',
      () async {
        server.failNext('GET', '/flights');
        var e = await failure(call((a) => a.flights.listFlights()));
        expect((e.status, e.code), (500, 'INTERNAL_ERROR'));
        expect((await call((a) => a.flights.listFlights())).total, 0);

        server.failNext('GET', '/flights', status: 0);
        e = await failure(call((a) => a.flights.listFlights()));
        expect(e.code, ApiError.network);
      },
    );

    test(
      'unknown or draft Flight is 404; other paths go to the fallback',
      () async {
        final draft = server.seedFlight(status: 'draft');
        final e = await failure(
          call((a) => a.flights.getFlight(flightId: id(draft.id))),
        );
        expect((e.status, e.code), (404, 'NOT_FOUND'));

        final withFallback = FakeFlightApi(
          now: () => now,
          fallback: (o) async => (200, {'ok': o.path}),
        );
        final (status, body) = await withFallback.handle(
          RequestOptions(path: '/courses', method: 'GET'),
        );
        expect(status, 200);
        expect(body, {'ok': '/courses'});
      },
    );

    test('every response parses as the generated FlightDetail', () async {
      final f = server.seedFlight(
        courseRequestStatus: 'change_requested',
        members: const [
          (FakeFlightApi.golfer, 'accepted'),
          (FakeFlightApi.otherGolfer, 'requested'),
        ],
      );
      for (final viewer in [
        FakeFlightApi.host.id,
        FakeFlightApi.golfer.id,
        FakeFlightApi.otherGolfer.id,
      ]) {
        server.viewerId = viewer;
        final (status, body) = await server.handle(
          RequestOptions(path: '/flights/${f.id}', method: 'GET'),
        );
        expect(status, 200);
        expect(
          () => FlightDetail.fromJson(body! as Map<String, Object?>),
          returnsNormally,
        );
      }
    });
  });
}
