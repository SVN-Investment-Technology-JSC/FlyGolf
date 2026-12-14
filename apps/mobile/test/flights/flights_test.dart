import 'dart:async';
import 'dart:convert';
import 'dart:math';

import 'package:dio/dio.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:flygolf/api/api_client.dart';
import 'package:flygolf/api/api_error.dart';
import 'package:flygolf/api/generated/fly_golf_api.dart';
import 'package:flygolf/api/token_store.dart';
import 'package:flygolf/app/providers.dart';
import 'package:flygolf/auth/session.dart';
import 'package:flygolf/flights/flights.dart';
import 'package:flygolf/storage/key_value_store.dart';

import '../support/fake_adapter.dart';
import '../support/fake_flight_api.dart';

final now = DateTime.utc(2026, 12, 12, 3);

class FixedSession extends SessionController {
  @override
  SessionState build() => const SessionState(loading: false);
}

/// Container wired to [FakeFlightApi]; [gate] lets a test hold a request until it completes.
({ProviderContainer c, FakeFlightApi api, FakeAdapter adapter}) make({
  Future<void> Function(RequestOptions o)? gate,
}) {
  final api = FakeFlightApi(now: () => now);
  final adapter = FakeAdapter((o) async {
    await gate?.call(o);
    return api.handle(o);
  });
  final c = ProviderContainer(
    overrides: [
      sessionProvider.overrideWith(FixedSession.new),
      apiClientProvider.overrideWith(
        (ref) => ApiClient(
          baseUrl: 'http://api.test/api/v1',
          store: TokenStore(MemoryKeyValueStore()),
          adapter: adapter,
        ),
      ),
    ],
  );
  addTearDown(c.dispose);
  return (c: c, api: api, adapter: adapter);
}

Future<FlightSearchState> settled(ProviderContainer c) async {
  for (var i = 0; i < 50; i++) {
    final s = c.read(flightSearchProvider);
    if (!s.loading && !s.loadingMore) return s;
    await Future<void>.delayed(Duration.zero);
  }
  fail('flight search did not settle');
}

Iterable<RequestOptions> listRequests(FakeAdapter a) =>
    a.requests.where((o) => o.method == 'GET' && o.path == '/flights');

void main() {
  group('FlightSearch', () {
    test('default filter: open slots only, page 1 of 20', () async {
      final m = make();
      m.api.seedFlight();
      final sub = m.c.listen(flightSearchProvider, (_, _) {});
      addTearDown(sub.close);
      final s = await settled(m.c);
      expect(s.items, hasLength(1));
      final q = listRequests(m.adapter).single.queryParameters;
      expect(q, {'hasOpenSlots': true, 'page': 1, 'pageSize': 20});
    });

    test('filter sends date, course and open-slot flag (BE-01)', () async {
      final m = make();
      final sub = m.c.listen(flightSearchProvider, (_, _) {});
      addTearDown(sub.close);
      await settled(m.c);
      m.c
          .read(flightSearchProvider.notifier)
          .setFilter(
            const FlightFilter(
              date: '2026-12-13',
              course: CourseRef(
                '00000000-0000-4000-8000-0000000000c1',
                'Sân A',
              ),
              openOnly: false,
            ),
          );
      await settled(m.c);
      expect(listRequests(m.adapter).last.queryParameters, {
        'date': '2026-12-13',
        'courseId': '00000000-0000-4000-8000-0000000000c1',
        'hasOpenSlots': false,
        'page': 1,
        'pageSize': 20,
      });
    });

    test('a late answer for an old filter is dropped (BE-02)', () async {
      final hold = Completer<void>();
      var first = true;
      final m = make(
        gate: (o) async {
          if (o.path == '/flights' && first) {
            first = false;
            await hold.future;
          }
        },
      );
      m.api
        ..seedFlight(teeIn: const Duration(days: 1))
        ..seedFlight(at: FakeFlightApi.closedCourse);
      final sub = m.c.listen(flightSearchProvider, (_, _) {});
      addTearDown(sub.close);
      await Future<void>.delayed(Duration.zero);
      m.c
          .read(flightSearchProvider.notifier)
          .setFilter(
            const FlightFilter(
              course: CourseRef(
                '00000000-0000-4000-8000-0000000000c2',
                'Long Biên',
              ),
            ),
          );
      final s = await settled(m.c);
      hold.complete();
      await Future<void>.delayed(const Duration(milliseconds: 10));
      expect(s.total, 1);
      expect(m.c.read(flightSearchProvider).total, 1);
      expect(
        m.c.read(flightSearchProvider).items.single.course.id.value,
        FakeFlightApi.closedCourse.id,
      );
    });

    test(
      'paging stops at the total and does not request twice (BE-03)',
      () async {
        final m = make();
        for (var i = 0; i < 45; i++) {
          m.api.seedFlight(teeIn: Duration(hours: 24 + i));
        }
        final sub = m.c.listen(flightSearchProvider, (_, _) {});
        addTearDown(sub.close);
        await settled(m.c);
        final n = m.c.read(flightSearchProvider.notifier);
        await Future.wait([n.loadMore(), n.loadMore()]);
        await n.loadMore();
        await n.loadMore();
        final s = m.c.read(flightSearchProvider);
        expect(s.items, hasLength(45));
        expect(s.hasMore, isFalse);
        expect(listRequests(m.adapter).map((o) => o.queryParameters['page']), [
          1,
          2,
          3,
        ]);
      },
    );

    test('first page error, later page error keeps the list (BE-04)', () async {
      final m = make();
      for (var i = 0; i < 25; i++) {
        m.api.seedFlight(teeIn: Duration(hours: 24 + i));
      }
      m.api.failNext('GET', '/flights');
      final sub = m.c.listen(flightSearchProvider, (_, _) {});
      addTearDown(sub.close);
      var s = await settled(m.c);
      expect(s.error?.code, 'INTERNAL_ERROR');
      await m.c.read(flightSearchProvider.notifier).refresh();
      expect(m.c.read(flightSearchProvider).items, hasLength(20));
      m.api.failNext('GET', '/flights', status: 0);
      await m.c.read(flightSearchProvider.notifier).loadMore();
      s = m.c.read(flightSearchProvider);
      expect(s.items, hasLength(20));
      expect(s.loadMoreError?.code, ApiError.network);
    });
  });

  group('courseFlightsProvider', () {
    test('asks for 3 open Flights of the course', () async {
      final m = make();
      for (var i = 0; i < 4; i++) {
        m.api.seedFlight(teeIn: Duration(days: 1 + i));
      }
      final r = await m.c.read(
        courseFlightsProvider(FakeFlightApi.course.id).future,
      );
      expect(r.items, hasLength(3));
      expect(r.total, 4);
      expect(listRequests(m.adapter).single.queryParameters, {
        'courseId': FakeFlightApi.course.id,
        'pageSize': 3,
      });
    });
  });

  group('FlightDetailNotifier', () {
    test('404 fails at once without retrying (BE-05)', () async {
      final m = make();
      final sub = m.c.listen(
        flightDetailProvider('00000000-0000-4000-8000-00000000dead'),
        (_, _) {},
      );
      addTearDown(sub.close);
      await expectLater(
        m.c.read(
          flightDetailProvider('00000000-0000-4000-8000-00000000dead').future,
        ),
        throwsA(isA<ApiError>().having((e) => e.code, 'code', 'NOT_FOUND')),
      );
      await Future<void>.delayed(const Duration(milliseconds: 50));
      expect(m.adapter.requests, hasLength(1));
    });

    test('an action shows the answer without another GET and refreshes lists (BE-06)', () async {
      final m = make();
      final f = m.api.seedFlight();
      final listSub = m.c.listen(flightSearchProvider, (_, _) {});
      final sub = m.c.listen(flightDetailProvider(f.id), (_, _) {});
      addTearDown(listSub.close);
      addTearDown(sub.close);
      await settled(m.c);
      await m.c.read(flightDetailProvider(f.id).future);
      final before = m.adapter.requests.length;

      await m.c
          .read(flightDetailProvider(f.id).notifier)
          .requestJoin('  Cho mình vào nhé ');
      final d = m.c.read(flightDetailProvider(f.id)).value!;
      expect(d.viewerRole, FlightViewerRole.requested);
      final sent = m.adapter.requests.sublist(before);
      expect(sent.first.method, 'POST');
      expect(jsonDecode(sent.first.data as String), {
        'message': 'Cho mình vào nhé',
      });
      expect(
        sent.where((o) => o.method == 'GET' && o.path.contains(f.id)),
        isEmpty,
      );
      await settled(m.c);
      expect(listRequests(m.adapter).length, 2);
    });

    test(
      '409 reloads the Flight and still reports the error (BE-07)',
      () async {
        final m = make();
        final f = m.api.seedFlight(
          capacity: 2,
          members: const [(FakeFlightApi.golfer, 'requested')],
        );
        m.api.viewerId = FakeFlightApi.host.id;
        final sub = m.c.listen(flightDetailProvider(f.id), (_, _) {});
        addTearDown(sub.close);
        final d = await m.c.read(flightDetailProvider(f.id).future);
        final pending = d.members.last.id.value;
        // Someone else fills the last seat before the host taps Accept.
        m.api.seedFlight();
        f.members.add(
          FakeMember(
            id: 'x',
            userId: FakeFlightApi.otherGolfer.id,
            status: 'accepted',
            isHost: false,
            requestedAt: now,
          ),
        );
        await expectLater(
          m.c.read(flightDetailProvider(f.id).notifier).accept(pending),
          throwsA(isA<ApiError>().having((e) => e.code, 'code', 'FLIGHT_FULL')),
        );
        await Future<void>.delayed(const Duration(milliseconds: 10));
        expect(
          m.adapter.requests.where(
            (o) => o.method == 'GET' && o.path == '/flights/${f.id}',
          ),
          hasLength(2),
        );
        expect(m.c.read(flightDetailProvider(f.id)).value!.openSlots, 0);
      },
    );

    test('edit sends only the changed fields with the row version', () async {
      final m = make();
      final f = m.api.seedFlight();
      m.api.viewerId = FakeFlightApi.host.id;
      final sub = m.c.listen(flightDetailProvider(f.id), (_, _) {});
      addTearDown(sub.close);
      await m.c.read(flightDetailProvider(f.id).future);
      await m.c
          .read(flightDetailProvider(f.id).notifier)
          .edit(const UpdateFlightInput(rowVersion: 1, description: 'Mới'));
      final patch = m.adapter.requests.lastWhere((o) => o.method == 'PATCH');
      expect(jsonDecode(patch.data as String), {
        'rowVersion': 1,
        'description': 'Mới',
      });
      expect(m.c.read(flightDetailProvider(f.id)).value!.rowVersion, 2);
    });
  });

  group('createFlight', () {
    CreateFlightInput input() => CreateFlightInput(
      courseId: Uuid(FakeFlightApi.course.id),
      teeTime: DateTime2(now.add(const Duration(days: 1))),
      audience: CreateFlightInputAudience.singleJoin,
      capacity: 4,
      minPlayers: 2,
      companionsCount: 0,
      recruitDeadline: DateTime2(now.add(const Duration(hours: 12))),
      purpose: const FlightPurpose('social'),
    );

    test('a retry with the same key creates one Flight (BE-08)', () async {
      final m = make();
      final creator = m.c.read(flightCreatorProvider);
      final key = newIdempotencyKey(Random(1));
      m.api.failNext('POST', '/flights', status: 0);
      await expectLater(creator.create(input(), key), throwsA(isA<ApiError>()));
      final a = await creator.create(input(), key);
      final b = await creator.create(input(), key);
      expect(b.id.value, a.id.value);
      expect(m.api.flights, hasLength(1));
      final keys = m.adapter.requests
          .where((o) => o.method == 'POST')
          .map((o) => o.headers['Idempotency-Key'])
          .toSet();
      expect(keys, {key});
    });

    test('keys are UUID v4 and differ', () {
      final a = newIdempotencyKey();
      final b = newIdempotencyKey();
      expect(
        RegExp(
          r'^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$',
        ).hasMatch(a),
        isTrue,
      );
      expect(a, isNot(b));
    });
  });

  group('reference data', () {
    test('purposes sorted by sortOrder; rules', () async {
      final m = make();
      m.api.purposes = [
        {'code': 'practice', 'label': 'Luyện tập', 'sortOrder': 2},
        {'code': 'social', 'label': 'Giao lưu', 'sortOrder': 1},
      ];
      final p = await m.c.read(flightPurposesProvider.future);
      expect(p.map((x) => x.code.value), ['social', 'practice']);
      final r = await m.c.read(flightRulesProvider.future);
      expect(r.minLeadTimeHours, 2);
    });
  });
}
