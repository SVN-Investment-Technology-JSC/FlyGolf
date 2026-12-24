import 'dart:async';
import 'dart:convert';

import 'package:dio/dio.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:flygolf/auth/session.dart';
import 'package:flygolf/flights/create_flight_screen.dart';
import 'package:flygolf/i18n/strings.g.dart';
import 'package:flygolf/theme/theme.dart';
import 'package:go_router/go_router.dart';
import 'package:material_ui/material_ui.dart';

import '../support/courses_fixture.dart';
import '../support/fake_adapter.dart';
import '../support/fake_flight_api.dart';

class FixedSession extends SessionController {
  @override
  SessionState build() => const SessionState(loading: false);
}

final course1 = FakeCourse(id: courseId(1), name: 'Sân Golf 1');

class Harness {
  Harness(this.api, this.adapter);

  final FakeFlightApi api;
  final FakeAdapter adapter;

  List<RequestOptions> sent(String method, [String? pathPart]) => adapter
      .requests
      .where(
        (o) =>
            o.method == method &&
            (pathPart == null || o.path.contains(pathPart)),
      )
      .toList();

  Map<String, Object?> body(RequestOptions o) =>
      jsonDecode(o.data as String) as Map<String, Object?>;
}

Future<Harness> pump(
  WidgetTester tester, {
  required String initial,
  void Function(FakeFlightApi api)? seed,
  Map<String, Object?>? course,
}) async {
  LocaleSettings.setLocaleSync(AppLocale.vi);
  tester.view.physicalSize = const Size(1200, 4200);
  tester.view.devicePixelRatio = 3;
  addTearDown(tester.view.reset);
  final api = FakeFlightApi(
    fallback: (o) async => switch (o.path) {
      final p when p == '/courses/${courseId(1)}' => (
        200,
        course ?? courseDetail(1),
      ),
      '/courses' => (200, page([courseSummary(1)])),
      _ => (404, {'code': 'NOT_FOUND', 'message': ''}),
    },
  );
  api.courses[course1.id] = course1;
  seed?.call(api);
  final adapter = FakeAdapter(api.handle);
  final router = GoRouter(
    initialLocation: initial,
    routes: [
      GoRoute(
        path: '/flights',
        builder: (_, _) => const Scaffold(body: Text('flights')),
        routes: [
          GoRoute(
            path: 'create',
            builder: (_, _) => const CreateFlightScreen(),
          ),
          GoRoute(
            path: ':flightId',
            builder: (_, s) =>
                Scaffold(body: Text('flight ${s.pathParameters['flightId']}')),
            routes: [
              GoRoute(
                path: 'edit',
                builder: (_, s) =>
                    CreateFlightScreen(flightId: s.pathParameters['flightId']),
              ),
            ],
          ),
        ],
      ),
      GoRoute(
        path: '/explore/courses/:courseId',
        builder: (_, _) => const Text('course'),
        routes: [
          GoRoute(
            path: 'create-flight',
            builder: (_, s) =>
                CreateFlightScreen(courseId: s.pathParameters['courseId']),
          ),
          GoRoute(
            path: 'flights/:flightId',
            builder: (_, s) =>
                Scaffold(body: Text('flight ${s.pathParameters['flightId']}')),
          ),
        ],
      ),
    ],
  );
  await tester.pumpWidget(
    ProviderScope(
      overrides: [
        ...await apiOverrides(adapter),
        sessionProvider.overrideWith(FixedSession.new),
      ],
      child: TranslationProvider(
        child: MaterialApp.router(theme: buildTheme(), routerConfig: router),
      ),
    ),
  );
  await tester.pumpAndSettle();
  return Harness(api, adapter);
}

Future<void> tap(WidgetTester tester, Finder f) async {
  await tester.ensureVisible(f);
  await tester.pumpAndSettle();
  await tester.tap(f);
  await tester.pumpAndSettle();
}

void main() {
  final createAt = '/explore/courses/${courseId(1)}/create-flight';

  testWidgets(
    'BE-17/UI-22: defaults from the course, then create and open it',
    (tester) async {
      final h = await pump(tester, initial: createAt);
      expect(find.text('Sân Golf 1'), findsOneWidget);
      expect(find.text('Sân cho phép 2–4 người'), findsOneWidget);
      expect(find.text('Báo sân trước 24 giờ.'), findsOneWidget);
      expect(find.textContaining('Sân nhận yêu cầu'), findsOneWidget);
      // Team courses are not offered.
      expect(find.text('team'), findsNothing);
      await tap(tester, find.text('Tạo Flight').last);
      final post = h.sent('POST', '/flights').single;
      final body = h.body(post);
      expect(body['courseId'], courseId(1));
      expect(body['audience'], 'single_join');
      expect((body['capacity'], body['minPlayers']), (4, 2));
      expect(body['companionsCount'], 0);
      expect(body['purpose'], 'social');
      expect(post.headers['Idempotency-Key'], isA<String>());
      final tee = DateTime.parse(body['teeTime']! as String);
      final deadline = DateTime.parse(body['recruitDeadline']! as String);
      // 12 hours before, unless that is under 30 minutes from now (then 1 hour before).
      final twelve = tee.subtract(const Duration(hours: 12));
      expect(
        tee.difference(deadline),
        twelve.isAfter(DateTime.now().add(const Duration(minutes: 30)))
            ? const Duration(hours: 12)
            : const Duration(hours: 1),
      );
      final id = h.api.flights.keys.single;
      expect(find.text('flight $id'), findsOneWidget);
    },
  );

  testWidgets('default tee time moves into the course intake window', (
    tester,
  ) async {
    final h = await pump(
      tester,
      initial: createAt,
      course: {
        ...courseDetail(1),
        'intakeWindows': [
          {
            'weekdays': [1, 2, 3, 4, 5, 6, 7],
            'opensAt': '07:32',
            'closesAt': '18:00',
          },
        ],
      },
    );
    expect(find.text('07:35'), findsOneWidget);
    await tap(tester, find.text('Tạo Flight').last);
    final tee = DateTime.parse(
      h.body(h.sent('POST', '/flights').single)['teeTime']! as String,
    );
    // 07:35 in Vietnam is 00:35 UTC.
    expect((tee.toUtc().hour, tee.toUtc().minute), (0, 35));
  });

  testWidgets('BE-17: full group asks for companions, default slots − 1', (
    tester,
  ) async {
    final h = await pump(tester, initial: createAt);
    expect(find.text('Số người đi cùng bạn'), findsNothing);
    await tap(tester, find.text('Nhóm đủ người'));
    expect(find.text('Sân cho phép 4–4 người'), findsOneWidget);
    expect(find.text('Số người đi cùng bạn'), findsOneWidget);
    await tap(tester, find.byTooltip('Giảm Số người đi cùng bạn'));
    await tap(tester, find.text('Tạo Flight').last);
    final body = h.body(h.sent('POST', '/flights').single);
    expect(body['audience'], 'full_group');
    expect((body['capacity'], body['minPlayers']), (4, 4));
    expect(body['companionsCount'], 2);
  });

  testWidgets(
    'BE-08/UI-27: a retry after a lost answer reuses the key (one Flight)',
    (tester) async {
      final h = await pump(
        tester,
        initial: createAt,
        seed: (api) => api.failNext('POST', '/flights', status: 0),
      );
      await tap(tester, find.text('Tạo Flight').last);
      expect(
        find.text('Không kết nối được. Kiểm tra mạng rồi thử lại.'),
        findsOneWidget,
      );
      await tap(tester, find.text('Tạo Flight').last);
      final posts = h.sent('POST', '/flights');
      expect(posts, hasLength(2));
      expect(
        posts[1].headers['Idempotency-Key'],
        posts[0].headers['Idempotency-Key'],
      );
      expect(h.api.flights, hasLength(1));
    },
  );

  testWidgets('UI-25: changing the form after an error uses a new key', (
    tester,
  ) async {
    final h = await pump(
      tester,
      initial: createAt,
      seed: (api) => api.failNext(
        'POST',
        '/flights',
        status: 422,
        code: 'OUT_OF_COURSE_LIMITS',
      ),
    );
    await tap(tester, find.text('Tạo Flight').last);
    expect(find.text('Ngoài giới hạn sân cho phép.'), findsOneWidget);
    await tap(tester, find.byTooltip('Giảm Số chỗ (kể cả bạn)'));
    await tap(tester, find.text('Tạo Flight').last);
    final posts = h.sent('POST', '/flights');
    expect(h.body(posts[1])['capacity'], 3);
    expect(
      posts[1].headers['Idempotency-Key'],
      isNot(posts[0].headers['Idempotency-Key']),
    );
  });

  testWidgets('UI-24: checks before sending (tee time too soon)', (
    tester,
  ) async {
    final h = await pump(
      tester,
      initial: createAt,
      seed: (api) => api.minLeadTimeHours = 72,
    );
    await tap(tester, find.text('Tạo Flight').last);
    expect(
      find.text('Giờ chơi phải sau hiện tại ít nhất 72 giờ.'),
      findsOneWidget,
    );
    expect(h.sent('POST', '/flights'), isEmpty);
  });

  testWidgets(
    'BE-18: a 422 field error from the server shows under its field',
    (tester) async {
      final h = await pump(tester, initial: createAt);
      // The server's rule changed after the form loaded its rules.
      h.api.minLeadTimeHours = 72;
      await tap(tester, find.text('Tạo Flight').last);
      expect(h.sent('POST', '/flights'), hasLength(1));
      expect(
        find.text('Giờ chơi quá gần hiện tại. Chọn giờ muộn hơn.'),
        findsOneWidget,
      );
      expect(h.api.flights, isEmpty);
    },
  );

  testWidgets('UI-23: from the Flight tab the course must be picked', (
    tester,
  ) async {
    final h = await pump(tester, initial: '/flights/create');
    await tap(tester, find.text('Tạo Flight').last);
    expect(find.text('Chọn sân.'), findsOneWidget);
    expect(h.sent('POST', '/flights'), isEmpty);
    await tap(tester, find.text('Chọn sân').first);
    await tap(tester, find.text('Sân Golf 1 · Long Biên'));
    expect(find.text('Sân cho phép 2–4 người'), findsOneWidget);
    await tap(tester, find.text('Tạo Flight').last);
    expect(h.sent('POST', '/flights'), hasLength(1));
    expect(find.text('flight ${h.api.flights.keys.single}'), findsOneWidget);
  });

  group('Edit (T18.S3: schedule may change)', () {
    late String id;
    void seed(FakeFlightApi api) {
      id = api
          .seedFlight(
            at: course1,
            members: const [(FakeFlightApi.golfer, 'accepted')],
          )
          .id;
      api.viewerId = FakeFlightApi.host.id;
    }

    testWidgets(
      'BE-22/UI-33/UI-34, T18 UI-18: sends only changed fields; no schedule warning',
      (tester) async {
        late Harness h;
        h = await pump(tester, initial: '/flights', seed: seed);
        GoRouter.of(tester.element(find.text('flights'))).go('/flights/$id');
        await tester.pumpAndSettle();
        unawaited(
          GoRouter.of(tester.element(find.text('flight $id')))
              .push('/flights/$id/edit'),
        );
        await tester.pumpAndSettle();
        expect(find.text('Sửa Flight'), findsOneWidget);
        expect(
          find.textContaining('dời giờ quá 60 phút là đổi lịch'),
          findsOneWidget,
        );
        expect(find.byTooltip('Giảm Số chỗ (kể cả bạn)'), findsOneWidget);
        await tap(tester, find.byTooltip('Giảm Số chỗ (kể cả bạn)'));
        // 2 people are in: slots cannot go below 2.
        await tap(tester, find.byTooltip('Giảm Số chỗ (kể cả bạn)'));
        expect(
          tester
              .widget<IconButton>(
                find.ancestor(
                  of: find.byTooltip('Giảm Số chỗ (kể cả bạn)'),
                  matching: find.byType(IconButton),
                ),
              )
              .onPressed,
          isNull,
        );
        await tester.enterText(find.byType(TextField).last, 'Chơi vui');
        await tap(tester, find.text('Lưu thay đổi'));
        final patch = h.sent('PATCH').single;
        expect(h.body(patch), {
          'rowVersion': 1,
          'capacity': 2,
          'description': 'Chơi vui',
        });
        expect(find.text('Đổi lịch Flight?'), findsNothing);
        expect(find.text('flight $id'), findsOneWidget);
        expect(find.text('Đã lưu thay đổi.'), findsOneWidget);
      },
    );

    /// Opens the edit form and types a new day in the date picker's input mode.
    Future<Harness> moveDay(
      WidgetTester tester, {
      String? courseRequestStatus,
    }) async {
      final h = await pump(
        tester,
        initial: '/flights',
        seed: (api) {
          seed(api);
          if (courseRequestStatus != null) {
            api.flights[id]!.courseRequest = null;
            api.flights.remove(id);
            id = api
                .seedFlight(
                  at: course1,
                  members: const [(FakeFlightApi.golfer, 'accepted')],
                  courseRequestStatus: courseRequestStatus,
                )
                .id;
          }
        },
      );
      unawaited(
        GoRouter.of(tester.element(find.text('flights')))
            .push('/flights/$id/edit'),
      );
      await tester.pumpAndSettle();
      final tee = h.api.flights[id]!.teeTime.add(const Duration(days: 1));
      final local = tee.toUtc().add(const Duration(hours: 7));
      await tap(tester, find.text('Ngày chơi'));
      await tap(tester, find.byIcon(Icons.edit_outlined));
      await tester.enterText(
        find.byType(TextField).last,
        '${local.month.toString().padLeft(2, '0')}/'
        '${local.day.toString().padLeft(2, '0')}/${local.year}',
      );
      await tap(tester, find.text('OK'));
      return h;
    }

    testWidgets('T18 UI-17: a new day warns first, then sends the tee time', (
      tester,
    ) async {
      final h = await moveDay(tester);
      final before = h.api.flights[id]!.scheduleVersion;
      await tap(tester, find.text('Lưu thay đổi'));
      expect(find.text('Đổi lịch Flight?'), findsOneWidget);
      expect(find.textContaining('Bạn đổi ngày.'), findsOneWidget);
      expect(
        find.byKey(const ValueKey('schedule-course-request')),
        findsNothing,
      );
      await tap(tester, find.byKey(const ValueKey('confirm-schedule')));
      final body = h.body(h.sent('PATCH').single);
      expect(body.keys, containsAll(['rowVersion', 'teeTime']));
      expect(body.containsKey('courseId'), isFalse);
      expect(h.api.flights[id]!.scheduleVersion, before + 1);
      expect(find.text('Đã lưu thay đổi.'), findsOneWidget);
    });

    testWidgets('T18 UI-17: "Review" keeps the form and sends nothing', (
      tester,
    ) async {
      final h = await moveDay(tester, courseRequestStatus: 'pending');
      await tap(tester, find.text('Lưu thay đổi'));
      // An open course request is cancelled by a schedule change: say so.
      expect(
        find.byKey(const ValueKey('schedule-course-request')),
        findsOneWidget,
      );
      await tap(tester, find.text('Xem lại'));
      expect(h.sent('PATCH'), isEmpty);
      expect(find.text('Sửa Flight'), findsOneWidget);
    });

    testWidgets(
      'BE-23/UI-35, T18 UI-19: someone else edited: reload, keep the form',
      (tester) async {
        late Harness h;
        h = await pump(
          tester,
          initial: '/flights',
          seed: (api) {
            seed(api);
            api.failNext(
              'PATCH',
              '/flights/',
              status: 409,
              code: 'STALE_VERSION',
            );
          },
        );
        unawaited(
          GoRouter.of(tester.element(find.text('flights')))
              .push('/flights/$id/edit'),
        );
        await tester.pumpAndSettle();
        await tester.enterText(find.byType(TextField).last, 'Chơi vui');
        await tap(tester, find.text('Lưu thay đổi'));
        expect(
          find.text(
            'Flight vừa được người khác sửa. Đã tải lại, kiểm tra rồi lưu lại.',
          ),
          findsOneWidget,
        );
        expect(h.sent('GET', '/flights/$id'), hasLength(2));
        expect(find.text('Chơi vui'), findsOneWidget);
        await tap(tester, find.text('Lưu thay đổi'));
        expect(h.sent('PATCH'), hasLength(2));
        expect(find.text('Đã lưu thay đổi.'), findsOneWidget);
      },
    );

    testWidgets(
      'MT-14: another edit is kept for fields this user did not change',
      (tester) async {
        late Harness h;
        h = await pump(tester, initial: '/flights', seed: seed);
        unawaited(
          GoRouter.of(tester.element(find.text('flights')))
              .push('/flights/$id/edit'),
        );
        await tester.pumpAndSettle();
        // The other phone saves a new description after this form loaded.
        h.api.flights[id]!
          ..description = 'Đổi ở máy khác'
          ..rowVersion += 1;
        await tap(tester, find.byTooltip('Giảm Số chỗ (kể cả bạn)'));
        await tap(tester, find.text('Lưu thay đổi'));
        expect(
          find.text(
            'Flight vừa được người khác sửa. Đã tải lại, kiểm tra rồi lưu lại.',
          ),
          findsOneWidget,
        );
        expect(find.text('Đổi ở máy khác'), findsOneWidget);
        await tap(tester, find.text('Lưu thay đổi'));
        final patches = h.sent('PATCH');
        expect(patches, hasLength(2));
        expect(h.body(patches.last), {'rowVersion': 2, 'capacity': 3});
        expect(h.api.flights[id]!.description, 'Đổi ở máy khác');
        expect(h.api.flights[id]!.capacity, 3);
      },
    );

    testWidgets('no change: nothing is sent', (tester) async {
      final h = await pump(tester, initial: '/flights', seed: seed);
      unawaited(
        GoRouter.of(tester.element(find.text('flights')))
            .push('/flights/$id/edit'),
      );
      await tester.pumpAndSettle();
      await tap(tester, find.text('Lưu thay đổi'));
      expect(find.text('Chưa có thay đổi nào.'), findsOneWidget);
      expect(h.sent('PATCH'), isEmpty);
    });
  });

  group('scheduleChange (BR-08)', () {
    final tee = DateTime.utc(2026, 12, 26, 0, 30); // 07:30 in Vietnam
    ({bool course, bool day, bool time}) change(
      DateTime to, {
      String course = 'a',
    }) => scheduleChange(
      oldCourseId: 'a',
      newCourseId: course,
      oldTee: tee,
      newTee: to,
      thresholdMinutes: 60,
    );

    test('moving within the threshold is not a schedule change', () {
      expect(change(tee.add(const Duration(minutes: 60))), (
        course: false,
        day: false,
        time: false,
      ));
    });
    test('past the threshold, or across a Vietnam day, it is', () {
      expect(change(tee.add(const Duration(minutes: 65))).time, isTrue);
      // 23:30 the evening before in Vietnam: another day.
      final dayBefore = change(tee.subtract(const Duration(hours: 8)));
      expect(dayBefore.day, isTrue);
      expect(dayBefore.time, isFalse);
    });
    test('another course is a schedule change', () {
      expect(change(tee, course: 'b').course, isTrue);
    });
  });
}
