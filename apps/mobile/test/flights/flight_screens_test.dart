import 'dart:convert';

import 'package:dio/dio.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:flygolf/auth/session.dart';
import 'package:flygolf/flights/course_flights_block.dart';
import 'package:flygolf/flights/flight_detail_screen.dart';
import 'package:flygolf/flights/flights.dart';
import 'package:flygolf/flights/flights_screen.dart';
import 'package:flygolf/i18n/strings.g.dart';
import 'package:flygolf/theme/theme.dart';
import 'package:flygolf/util/external_apps.dart';
import 'package:flygolf/util/format.dart';
import 'package:go_router/go_router.dart';
import 'package:material_ui/material_ui.dart';

import '../support/courses_fixture.dart';
import '../support/fake_adapter.dart';
import '../support/fake_flight_api.dart';

class FixedSession extends SessionController {
  @override
  SessionState build() => const SessionState(loading: false);
}

class Harness {
  Harness(this.api, this.adapter, this.launched);

  final FakeFlightApi api;
  final FakeAdapter adapter;
  final List<Uri> launched;

  Iterable<RequestOptions> sent(String method, [String? pathPart]) =>
      adapter.requests.where(
        (o) =>
            o.method == method &&
            (pathPart == null || o.path.contains(pathPart)),
      );
}

/// Pumps the Flight screens on [FakeFlightApi]. `GET /courses` answers with two courses.
Future<Harness> pump(
  WidgetTester tester, {
  String initial = '/flights',
  void Function(FakeFlightApi api)? seed,
  AppLocale locale = AppLocale.vi,
  Widget? home,
}) async {
  LocaleSettings.setLocaleSync(locale);
  tester.view.physicalSize = const Size(1200, 3000);
  tester.view.devicePixelRatio = 3;
  addTearDown(tester.view.reset);
  final api = FakeFlightApi(
    fallback: (o) async => o.path == '/courses'
        ? (
            200,
            page([
              courseSummary(1, name: 'Sân Golf Long Biên'),
              courseSummary(2, name: 'Sân Golf Gò Vấp', area: areaGoVap),
            ]),
          )
        : (404, {'code': 'NOT_FOUND', 'message': ''}),
  );
  seed?.call(api);
  final adapter = FakeAdapter(api.handle);
  final launched = <Uri>[];
  final router = GoRouter(
    initialLocation: initial,
    routes: [
      GoRoute(
        path: '/flights',
        builder: (_, _) => const FlightsScreen(),
        routes: [
          GoRoute(path: 'create', builder: (_, _) => const Text('create')),
          GoRoute(
            path: ':flightId',
            builder: (_, s) =>
                FlightDetailScreen(flightId: s.pathParameters['flightId']!),
            routes: [
              GoRoute(
                path: 'edit',
                builder: (_, s) => Text('edit ${s.pathParameters['flightId']}'),
              ),
            ],
          ),
        ],
      ),
      GoRoute(
        path: '/explore/courses/:courseId',
        builder: (_, s) =>
            home ?? Text('course ${s.pathParameters['courseId']}'),
        routes: [
          GoRoute(
            path: 'flights/:flightId',
            builder: (_, s) => FlightDetailScreen(
              flightId: s.pathParameters['flightId']!,
              courseId: s.pathParameters['courseId'],
            ),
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
        externalLauncherProvider.overrideWithValue((u) async {
          launched.add(u);
          return true;
        }),
      ],
      child: TranslationProvider(
        child: MaterialApp.router(theme: buildTheme(), routerConfig: router),
      ),
    ),
  );
  await tester.pumpAndSettle();
  return Harness(api, adapter, launched);
}

Future<void> tapText(WidgetTester tester, String text) async {
  final f = find.text(text).last;
  await tester.ensureVisible(f);
  await tester.pumpAndSettle();
  await tester.tap(f);
  await tester.pumpAndSettle();
}

void main() {
  final vi = AppLocale.vi.buildSync();

  group('Flight list (S3)', () {
    testWidgets(
      'BE-12/UI-01: card shows time, both tags, slots; tap opens details',
      (tester) async {
        late FakeFlight f;
        final h = await pump(
          tester,
          seed: (api) => f = api.seedFlight(
            members: const [(FakeFlightApi.otherGolfer, 'accepted')],
            courseRequestStatus: 'pending',
          ),
        );
        expect(find.text(formatTeeTime(f.teeTime, vi)), findsOneWidget);
        expect(find.text('Đang tuyển'), findsOneWidget);
        expect(find.text('Chờ sân xác nhận'), findsOneWidget);
        expect(find.text('Còn 2 chỗ · 2/4'), findsOneWidget);
        expect(find.textContaining('Host Minh'), findsOneWidget);
        expect(
          h.sent('GET', '/flights').single.queryParameters['hasOpenSlots'],
          true,
        );
        await tapText(tester, 'Còn 2 chỗ · 2/4');
        expect(find.text('Chi tiết Flight'), findsOneWidget);
        expect(find.text('Thành viên (2/4)'), findsOneWidget);
      },
    );

    testWidgets('UI-03: empty list offers to create; with filters, to clear', (
      tester,
    ) async {
      final h = await pump(tester);
      expect(find.text('Chưa có Flight phù hợp'), findsOneWidget);
      expect(find.text('Tạo Flight'), findsNWidgets(2));
      await tapText(tester, 'Còn chỗ');
      expect(
        h.sent('GET', '/flights').last.queryParameters['hasOpenSlots'],
        false,
      );
      expect(find.text('Bỏ lọc'), findsOneWidget);
      await tapText(tester, 'Bỏ lọc');
      expect(
        h.sent('GET', '/flights').last.queryParameters['hasOpenSlots'],
        true,
      );
      expect(find.text('Đặt lại'), findsNothing);
    });

    testWidgets('UI-04: error then retry', (tester) async {
      final h = await pump(
        tester,
        seed: (api) => api
          ..seedFlight()
          ..failNext('GET', '/flights', status: 0),
      );
      expect(find.text('Chưa tải được'), findsOneWidget);
      await tapText(tester, 'Thử lại');
      expect(find.text('Còn 3 chỗ · 1/4'), findsOneWidget);
      expect(h.sent('GET', '/flights'), hasLength(2));
    });

    testWidgets('BE-01/UI-02: date filter "today" sends the Vietnam day', (
      tester,
    ) async {
      final h = await pump(tester);
      await tapText(tester, 'Ngày');
      expect(find.text('Chọn ngày chơi'), findsOneWidget);
      await tapText(tester, 'Hôm nay · ${formatDay(DateTime.now(), vi)}');
      expect(
        h.sent('GET', '/flights').last.queryParameters['date'],
        vietnamDate(DateTime.now()),
      );
      expect(find.text(formatDay(DateTime.now(), vi)), findsOneWidget);
      await tapText(tester, 'Đặt lại');
      expect(
        h.sent('GET', '/flights').last.queryParameters.containsKey('date'),
        isFalse,
      );
    });

    testWidgets(
      'BE-01/UI-02: course filter searches courses and sends courseId',
      (tester) async {
        final h = await pump(tester);
        await tapText(tester, 'Sân');
        expect(find.text('Sân Golf Gò Vấp · Gò Vấp'), findsOneWidget);
        await tester.enterText(find.byType(TextField).last, 'gò');
        await tester.pump(const Duration(milliseconds: 350));
        await tester.pumpAndSettle();
        expect(h.sent('GET', '/courses').last.queryParameters['q'], 'gò');
        await tapText(tester, 'Sân Golf Gò Vấp · Gò Vấp');
        expect(
          h.sent('GET', '/flights').last.queryParameters['courseId'],
          courseId(2),
        );
        expect(find.text('Sân Golf Gò Vấp'), findsOneWidget);
      },
    );

    testWidgets('UI-28: English card', (tester) async {
      await pump(tester, locale: AppLocale.en, seed: (api) => api.seedFlight());
      expect(find.text('Recruiting'), findsOneWidget);
      expect(find.text('3 open · 1/4'), findsOneWidget);
      expect(find.text('Open slots'), findsOneWidget);
      LocaleSettings.setLocaleSync(AppLocale.vi);
    });
  });

  group('Flight details (S4)', () {
    testWidgets(
      'BE-13/UI-08/UI-09: ask to join with a message, then cancel the request',
      (tester) async {
        late FakeFlight f;
        final h = await pump(
          tester,
          seed: (api) => f = api.seedFlight(),
          initial: '/flights/placeholder',
        );
        // The route above has no Flight; open the seeded one instead.
        GoRouter.of(tester.element(find.byType(Scaffold).first))
            .go('/flights/${f.id}');
        await tester.pumpAndSettle();
        expect(
          find.text('Số điện thoại chỉ hiện với thành viên Flight.'),
          findsOneWidget,
        );
        await tapText(tester, 'Xin vào Flight');
        await tester.enterText(find.byType(TextField).last, 'Cho mình vào');
        await tapText(tester, 'Gửi yêu cầu');
        final post = h.sent('POST', 'join-requests').single;
        expect(jsonDecode(post.data as String), {'message': 'Cho mình vào'});
        expect(
          find.text('Bạn đã gửi yêu cầu. Đang chờ Host duyệt.'),
          findsOneWidget,
        );
        expect(find.text('Xin vào Flight'), findsNothing);
        await tapText(tester, 'Hủy yêu cầu');
        expect(find.text('Đã hủy yêu cầu.'), findsOneWidget);
        expect(find.text('Xin vào Flight'), findsOneWidget);
      },
    );

    testWidgets('BE-07: full Flight error shows the message and reloads', (
      tester,
    ) async {
      late FakeFlight f;
      final h = await pump(
        tester,
        seed: (api) {
          f = api.seedFlight(capacity: 2);
          api.failNext(
            'POST',
            'join-requests',
            status: 409,
            code: 'FLIGHT_FULL',
          );
        },
        initial: '/flights',
      );
      await tapText(tester, 'Còn 1 chỗ · 1/2');
      final gets = h.sent('GET', '/flights/${f.id}').length;
      await tapText(tester, 'Xin vào Flight');
      await tapText(tester, 'Gửi yêu cầu');
      expect(find.text('Flight đã đủ người.'), findsOneWidget);
      expect(h.sent('GET', '/flights/${f.id}').length, gets + 1);
      // The sheet stays open so the user sees what happened and can close it.
      expect(find.text('Gửi yêu cầu'), findsOneWidget);
    });

    testWidgets(
      'BE-14/UI-13/UI-15: member sees the Host phone; hidden reason for others',
      (tester) async {
        final h = await pump(
          tester,
          seed: (api) => api.seedFlight(
            members: const [
              (FakeFlightApi.golfer, 'accepted'),
              (FakeFlightApi.otherGolfer, 'accepted'),
            ],
          ),
        );
        await tapText(tester, 'Còn 1 chỗ · 3/4');
        expect(find.text('Bạn đã ở trong Flight này.'), findsOneWidget);
        expect(
          find.text('Người này chưa đồng ý chia sẻ số điện thoại.'),
          findsOneWidget,
        );
        await tapText(tester, 'Gọi +84 900 000 101');
        expect(h.launched.single.toString(), 'tel:+84900000101');
        await tapText(tester, 'Rút khỏi Flight');
        expect(find.text('Rút khỏi Flight?'), findsOneWidget);
        await tapText(tester, 'Rút khỏi Flight');
        expect(find.text('Bạn đã rút khỏi Flight.'), findsOneWidget);
        expect(find.text('Xin vào Flight'), findsOneWidget);
      },
    );

    testWidgets('BE-15/UI-10: Host accepts once even when tapped twice', (
      tester,
    ) async {
      final h = await pump(
        tester,
        seed: (api) {
          api.seedFlight(
            minPlayers: 2,
            members: const [(FakeFlightApi.golfer, 'requested')],
          );
          api.viewerId = FakeFlightApi.host.id;
        },
      );
      await tapText(tester, 'Còn 3 chỗ · 1/4');
      expect(find.text('Yêu cầu tham gia (1)'), findsOneWidget);
      expect(find.textContaining('Handicap 18'), findsOneWidget);
      final accept = find.text('Duyệt');
      await tester.tap(accept);
      await tester.tap(accept, warnIfMissed: false);
      await tester.pumpAndSettle();
      expect(h.sent('POST', '/accept'), hasLength(1));
      expect(find.text('Đã duyệt Golfer Lan.'), findsOneWidget);
      expect(find.text('Yêu cầu tham gia (1)'), findsNothing);
      expect(find.text('Đủ người'), findsOneWidget);
      expect(find.text('Thành viên (2/4)'), findsOneWidget);
    });

    testWidgets(
      'BE-16/UI-17: cancel needs a reason; afterwards no actions remain',
      (tester) async {
        final h = await pump(
          tester,
          seed: (api) {
            api.seedFlight();
            api.viewerId = FakeFlightApi.host.id;
          },
        );
        await tapText(tester, 'Còn 3 chỗ · 1/4');
        await tester.tap(find.byTooltip('Tùy chọn của Host'));
        await tester.pumpAndSettle();
        expect(find.text('Đóng tuyển'), findsOneWidget);
        await tapText(tester, 'Hủy Flight');
        await tapText(tester, 'Hủy Flight');
        expect(find.text('Nhập lý do hủy.'), findsOneWidget);
        expect(h.sent('POST', '/cancel'), isEmpty);
        await tester.enterText(find.byType(TextField).last, 'Trời mưa');
        await tapText(tester, 'Hủy Flight');
        expect(jsonDecode(h.sent('POST', '/cancel').single.data as String), {
          'reason': 'Trời mưa',
        });
        expect(find.text('Lý do: Trời mưa'), findsOneWidget);
        expect(find.byTooltip('Tùy chọn của Host'), findsNothing);
        expect(find.text('Đã hủy'), findsOneWidget);
      },
    );

    testWidgets('UI-11: Host declines a request', (tester) async {
      final h = await pump(
        tester,
        seed: (api) {
          api.seedFlight(members: const [(FakeFlightApi.golfer, 'requested')]);
          api.viewerId = FakeFlightApi.host.id;
        },
      );
      await tapText(tester, 'Còn 3 chỗ · 1/4');
      await tapText(tester, 'Từ chối');
      expect(h.sent('POST', '/decline'), hasLength(1));
      expect(find.text('Đã từ chối Golfer Lan.'), findsOneWidget);
      expect(find.text('Yêu cầu tham gia (1)'), findsNothing);
      expect(find.text('Thành viên (1/4)'), findsOneWidget);
    });

    testWidgets('MT-06: a request reads the name once', (tester) async {
      final handle = tester.ensureSemantics();
      await pump(
        tester,
        seed: (api) {
          api.seedFlight(members: const [(FakeFlightApi.golfer, 'requested')]);
          api.viewerId = FakeFlightApi.host.id;
        },
      );
      await tapText(tester, 'Còn 3 chỗ · 1/4');
      expect(find.bySemanticsLabel(RegExp('Golfer Lan')), findsWidgets);
      expect(
        find.bySemanticsLabel(RegExp('Golfer Lan[^]*Golfer Lan')),
        findsNothing,
      );
      handle.dispose();
    });

    testWidgets('UI-16: close recruiting declines pending requests', (
      tester,
    ) async {
      await pump(
        tester,
        seed: (api) {
          api.seedFlight(members: const [(FakeFlightApi.golfer, 'requested')]);
          api.viewerId = FakeFlightApi.host.id;
        },
      );
      await tapText(tester, 'Còn 3 chỗ · 1/4');
      await tester.tap(find.byTooltip('Tùy chọn của Host'));
      await tester.pumpAndSettle();
      expect(find.text('Mở tuyển lại'), findsNothing);
      await tapText(tester, 'Đóng tuyển');
      expect(find.textContaining('Không mở lại được.'), findsOneWidget);
      await tapText(tester, 'Đóng tuyển');
      expect(find.text('Đã đóng tuyển.'), findsOneWidget);
      expect(find.text('Host đã ngừng nhận người.'), findsOneWidget);
      expect(find.text('Yêu cầu tham gia (1)'), findsNothing);
      await tester.tap(find.byTooltip('Tùy chọn của Host'));
      await tester.pumpAndSettle();
      expect(find.text('Đóng tuyển'), findsNothing);
      expect(find.text('Hủy Flight'), findsOneWidget);
    });

    testWidgets('UI-16: reopen a confirmed Flight after a warning', (
      tester,
    ) async {
      final h = await pump(
        tester,
        seed: (api) {
          api.seedFlight(status: 'confirmed', courseRequestStatus: 'confirmed');
          api.viewerId = FakeFlightApi.host.id;
        },
        initial: '/flights',
      );
      // Confirmed Flights are not in the open list; open the details directly.
      final id = h.api.flights.keys.single;
      GoRouter.of(tester.element(find.byType(Scaffold).first))
          .go('/flights/$id');
      await tester.pumpAndSettle();
      expect(find.text('Giờ sân đã xác nhận'), findsOneWidget);
      await tester.tap(find.byTooltip('Tùy chọn của Host'));
      await tester.pumpAndSettle();
      await tapText(tester, 'Mở tuyển lại');
      expect(find.textContaining('Xác nhận của sân sẽ bị hủy'), findsOneWidget);
      expect(h.sent('POST', 'reopen-recruitment'), isEmpty);
      await tapText(tester, 'Mở tuyển lại');
      expect(h.sent('POST', 'reopen-recruitment'), hasLength(1));
      expect(find.text('Đang tuyển'), findsOneWidget);
      expect(find.text('Giờ dự kiến; sân chưa xác nhận'), findsOneWidget);
    });

    testWidgets('UI-33: Host menu opens the edit form', (tester) async {
      late FakeFlight f;
      await pump(
        tester,
        seed: (api) {
          f = api.seedFlight();
          api.viewerId = FakeFlightApi.host.id;
        },
      );
      await tapText(tester, 'Còn 3 chỗ · 1/4');
      await tester.tap(find.byTooltip('Tùy chọn của Host'));
      await tester.pumpAndSettle();
      await tapText(tester, 'Sửa Flight');
      expect(find.text('edit ${f.id}'), findsOneWidget);
    });

    testWidgets('UI-21: blocked or missing Flight shows "not found"', (
      tester,
    ) async {
      await pump(
        tester,
        initial: '/flights/00000000-0000-4000-8000-00000000dead',
      );
      expect(find.text('Không tìm thấy Flight'), findsOneWidget);
    });
  });

  group('Flights at a course', () {
    testWidgets('UI-06: three cards and "See all" filters the Flight tab', (
      tester,
    ) async {
      final h = await pump(
        tester,
        initial: '/explore/courses/${FakeFlightApi.course.id}',
        home: const Scaffold(
          body: SingleChildScrollView(
            child: CourseFlightsBlock(
              course: CourseRef(
                '00000000-0000-4000-8000-0000000000c1',
                'Sân Golf Tân Sơn Nhất',
              ),
            ),
          ),
        ),
        seed: (api) {
          for (var i = 0; i < 4; i++) {
            api.seedFlight(teeIn: Duration(days: 1 + i));
          }
        },
      );
      expect(find.text('Flight đang tuyển ở sân'), findsOneWidget);
      expect(find.text('Còn 3 chỗ · 1/4'), findsNWidgets(3));
      await tapText(tester, 'Xem tất cả (4)');
      expect(
        h.sent('GET', '/flights').last.queryParameters['courseId'],
        FakeFlightApi.course.id,
      );
      expect(find.text('Sân Golf Tân Sơn Nhất'), findsOneWidget);
      expect(find.text('Còn 3 chỗ · 1/4'), findsWidgets);
    });

    testWidgets('UI-06: empty and error lines', (tester) async {
      await pump(
        tester,
        initial: '/explore/courses/${FakeFlightApi.course.id}',
        home: const Scaffold(
          body: CourseFlightsBlock(
            course: CourseRef('00000000-0000-4000-8000-0000000000c1', 'A'),
          ),
        ),
        seed: (api) => api.failNext('GET', '/flights', status: 0),
      );
      expect(find.text('Chưa tải được Flight ở sân.'), findsOneWidget);
      await tapText(tester, 'Thử lại');
      expect(
        find.text('Chưa có Flight nào đang tuyển ở sân này.'),
        findsOneWidget,
      );
    });
  });
}
