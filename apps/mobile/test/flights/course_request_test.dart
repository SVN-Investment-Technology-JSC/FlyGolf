import 'dart:convert';

import 'package:flutter_test/flutter_test.dart';
import 'package:flygolf/components/ui/ui.dart';
import 'package:flygolf/flights/flight_card.dart';
import 'package:flygolf/flights/flight_detail_screen.dart';
import 'package:flygolf/i18n/strings.g.dart';
import 'package:flygolf/util/format.dart';
import 'package:material_ui/material_ui.dart';

import '../support/fake_flight_api.dart';
import 'flight_screens_test.dart' show pump, tapText;

const fid = '00000000-0000-4000-8000-f00000000001';

/// 06:30 on 06/01 in Vietnam: far enough ahead, and the same in every test time zone.
final tee = DateTime.utc(2030, 1, 5, 23, 30);

/// Seeds one Flight at [tee]; [request] sets the course's answer as the partner would have.
FakeFlight seed(
  FakeFlightApi api, {
  String status = 'recruiting',
  List<(FakeUser, String)> members = const [],
  String? request,
  DateTime? proposed,
  String? note,
  String? via,
  bool asHost = true,
}) {
  final f = api.seedFlight(id: fid, status: status, members: members)
    ..teeTime = tee
    ..recruitDeadline = tee.subtract(const Duration(hours: 12));
  if (request != null) {
    api.respondCourseRequest(
      f,
      request,
      proposedTeeTime: proposed,
      partnerNote: note,
      confirmedVia: via,
    );
  }
  if (asHost) api.viewerId = FakeFlightApi.host.id;
  return f;
}

const member = [(FakeFlightApi.golfer, 'accepted')];

Finder inTags(Finder f) =>
    find.descendant(of: find.byType(FlightTags), matching: f);

Finder inSection(Finder f) =>
    find.descendant(of: find.byType(CourseRequestSection), matching: f);

void main() {
  final vi = AppLocale.vi.buildSync();

  group('Course request section (T17)', () {
    testWidgets('no request: Host sees the hint and the send button', (
      tester,
    ) async {
      await pump(tester, initial: '/flights/$fid', seed: (api) => seed(api));
      expect(find.text('Yêu cầu sân'), findsOneWidget);
      expect(find.text('Chưa gửi yêu cầu sân'), findsOneWidget);
      expect(
        find.text(
          'Có thể gửi trước khi đủ người. Sân xác nhận theo khung giờ tiếp nhận.',
        ),
        findsOneWidget,
      );
      expect(find.text('Gửi yêu cầu sân'), findsOneWidget);
    });

    testWidgets('no request, member view: no button', (tester) async {
      await pump(
        tester,
        initial: '/flights/$fid',
        seed: (api) =>
            seed(api, status: 'ready', members: member, asHost: false),
      );
      expect(find.text('Chưa gửi yêu cầu sân'), findsOneWidget);
      expect(find.text('Gửi yêu cầu sân'), findsNothing);
      expect(
        find.textContaining('Có thể gửi trước khi đủ người'),
        findsNothing,
      );
    });

    testWidgets(
      'send sheet: consent required, note limit, one call on double tap',
      (tester) async {
        final h = await pump(
          tester,
          initial: '/flights/$fid',
          seed: (api) => seed(api),
        );
        await tapText(tester, 'Gửi yêu cầu sân');
        expect(
          find.text('Gửi yêu cầu cho Sân Golf Tân Sơn Nhất'),
          findsOneWidget,
        );
        expect(find.text(formatTeeTime(tee, vi)), findsWidgets);
        expect(find.text('4 (hiện có 1)'), findsOneWidget);
        expect(
          find.text(
            'Đây là yêu cầu, chưa phải đặt chỗ. Sân sẽ xác nhận, từ chối hoặc đề xuất giờ khác.',
          ),
          findsOneWidget,
        );
        expect(find.text('0/300 ký tự'), findsOneWidget);

        // Not ticked: error under the checkbox, nothing sent.
        await tapText(tester, 'Gửi yêu cầu');
        expect(
          find.text('Cần đồng ý để sân liên hệ xác nhận yêu cầu.'),
          findsOneWidget,
        );
        expect(h.sent('POST', 'course-request'), isEmpty);

        // Ticking clears the error.
        await tapText(
          tester,
          'Đồng ý để sân thấy số điện thoại của tôi để liên hệ xác nhận',
        );
        expect(
          find.text('Cần đồng ý để sân liên hệ xác nhận yêu cầu.'),
          findsNothing,
        );

        // Over 300 characters: message under the field, nothing sent.
        await tester.enterText(find.byType(TextField).last, 'a' * 301);
        await tester.pumpAndSettle();
        expect(
          find.text('Ghi chú tối đa 300 ký tự (đang có 301).'),
          findsOneWidget,
        );
        await tapText(tester, 'Gửi yêu cầu');
        expect(h.sent('POST', 'course-request'), isEmpty);

        await tester.enterText(
          find.byType(TextField).last,
          '  Cần thuê xe điện  ',
        );
        await tester.pumpAndSettle();
        expect(find.text('16/300 ký tự'), findsOneWidget);
        final submit = find.text('Gửi yêu cầu').last;
        await tester.ensureVisible(submit);
        await tester.pumpAndSettle();
        await tester.tap(submit);
        await tester.tap(submit, warnIfMissed: false);
        await tester.pumpAndSettle();

        final post = h.sent('POST', 'course-request').single;
        expect(jsonDecode(post.data as String), {
          'hostPhoneConsent': true,
          'note': 'Cần thuê xe điện',
        });
        expect(h.api.flights[fid]!.lastCourseRequestNote, 'Cần thuê xe điện');
        // Sheet closed, short confirmation, section now pending.
        expect(
          find.text('Gửi yêu cầu cho Sân Golf Tân Sơn Nhất'),
          findsNothing,
        );
        expect(find.text('Đã gửi yêu cầu cho sân.'), findsOneWidget);
        expect(find.text('Chờ sân xác nhận'), findsNWidgets(2));
        expect(
          find.text('Giờ mong muốn: ${formatTeeTime(tee, vi)}'),
          findsOneWidget,
        );
        expect(find.text('Gửi yêu cầu sân'), findsNothing);
      },
    );

    testWidgets('409 INVALID_STATE: clear message, reload, sheet closes', (
      tester,
    ) async {
      final h = await pump(
        tester,
        initial: '/flights/$fid',
        seed: (api) {
          seed(api);
          api.failNext(
            'POST',
            'course-request',
            status: 409,
            code: 'INVALID_STATE',
          );
        },
      );
      final gets = h.sent('GET', '/flights/$fid').length;
      await tapText(tester, 'Gửi yêu cầu sân');
      await tapText(
        tester,
        'Đồng ý để sân thấy số điện thoại của tôi để liên hệ xác nhận',
      );
      await tapText(tester, 'Gửi yêu cầu');
      expect(h.sent('POST', 'course-request'), hasLength(1));
      expect(
        find.text('Yêu cầu sân vừa thay đổi. Đã tải lại thông tin mới nhất.'),
        findsOneWidget,
      );
      expect(h.sent('GET', '/flights/$fid').length, gets + 1);
      expect(find.text('Gửi yêu cầu cho Sân Golf Tân Sơn Nhất'), findsNothing);
    });

    testWidgets('other errors keep the sheet open', (tester) async {
      final h = await pump(
        tester,
        initial: '/flights/$fid',
        seed: (api) {
          seed(api);
          api.failNext(
            'POST',
            'course-request',
            status: 409,
            code: 'COURSE_UNAVAILABLE',
          );
        },
      );
      await tapText(tester, 'Gửi yêu cầu sân');
      await tapText(
        tester,
        'Đồng ý để sân thấy số điện thoại của tôi để liên hệ xác nhận',
      );
      await tapText(tester, 'Gửi yêu cầu');
      expect(find.text('Sân hiện không nhận yêu cầu.'), findsOneWidget);
      expect(
        find.text('Gửi yêu cầu cho Sân Golf Tân Sơn Nhất'),
        findsOneWidget,
      );
      // The user can try again from the same sheet.
      await tapText(tester, 'Gửi yêu cầu');
      expect(h.sent('POST', 'course-request'), hasLength(2));
      expect(find.text('Đã gửi yêu cầu cho sân.'), findsOneWidget);
    });

    testWidgets('pending, member view: tag and wanted time, no buttons', (
      tester,
    ) async {
      await pump(
        tester,
        initial: '/flights/$fid',
        seed: (api) => seed(
          api,
          status: 'ready',
          members: member,
          request: 'pending',
          asHost: false,
        ),
      );
      expect(
        find.text('Giờ mong muốn: ${formatTeeTime(tee, vi)}'),
        findsOneWidget,
      );
      expect(
        find.text('Sân sẽ xác nhận, từ chối hoặc đề xuất giờ khác.'),
        findsOneWidget,
      );
      expect(inSection(find.text('Chờ sân xác nhận')), findsOneWidget);
      expect(inTags(find.text('Chờ sân xác nhận')), findsOneWidget);
      expect(inSection(find.byType(AppButton)), findsNothing);
      expect(find.text('Rút khỏi Flight'), findsOneWidget);
    });

    testWidgets('confirmed by FlyGolf on the course\'s behalf', (tester) async {
      late FakeFlight f;
      await pump(
        tester,
        initial: '/flights/$fid',
        seed: (api) {
          f = seed(
            api,
            status: 'confirmed',
            members: member,
            request: 'confirmed',
            via: 'admin_external',
            asHost: false,
          );
        },
      );
      final at = DateTime.parse(f.courseRequest!['respondedAt']! as String);
      expect(
        find.text('Sân đã xác nhận lúc ${formatDeadline(at)}'),
        findsOneWidget,
      );
      expect(find.text('FlyGolf xác nhận thay sân'), findsOneWidget);
      expect(find.text('Gửi lại yêu cầu'), findsNothing);
    });

    testWidgets('confirmed by the partner: no FlyGolf line', (tester) async {
      await pump(
        tester,
        initial: '/flights/$fid',
        seed: (api) => seed(
          api,
          status: 'confirmed',
          members: member,
          request: 'confirmed',
        ),
      );
      expect(find.textContaining('Sân đã xác nhận lúc'), findsOneWidget);
      expect(find.text('FlyGolf xác nhận thay sân'), findsNothing);
      expect(find.text('Gửi yêu cầu sân'), findsNothing);
    });

    testWidgets('rejected: Host may send again, member only reads', (
      tester,
    ) async {
      final h = await pump(
        tester,
        initial: '/flights/$fid',
        seed: (api) => seed(api, request: 'rejected'),
      );
      expect(find.text('Sân từ chối yêu cầu.'), findsOneWidget);
      expect(find.text('Bạn có thể gửi lại hoặc liên hệ sân.'), findsOneWidget);
      await tapText(tester, 'Gửi lại yêu cầu');
      await tapText(
        tester,
        'Đồng ý để sân thấy số điện thoại của tôi để liên hệ xác nhận',
      );
      await tapText(tester, 'Gửi yêu cầu');
      expect(h.sent('POST', 'course-request'), hasLength(1));
      expect(find.text('Sân từ chối yêu cầu.'), findsNothing);
      expect(find.text('Chờ sân xác nhận'), findsNWidgets(2));
    });

    testWidgets('rejected, member view: no resend', (tester) async {
      await pump(
        tester,
        initial: '/flights/$fid',
        seed: (api) => seed(
          api,
          status: 'ready',
          members: member,
          request: 'rejected',
          asHost: false,
        ),
      );
      expect(find.text('Sân từ chối yêu cầu.'), findsOneWidget);
      expect(find.text('Bạn có thể gửi lại hoặc liên hệ sân.'), findsNothing);
      expect(find.text('Gửi lại yêu cầu'), findsNothing);
    });

    testWidgets('buttons come only from allowedActions', (tester) async {
      // A cancelled Flight: the Host sees the rejection but cannot send again.
      await pump(
        tester,
        initial: '/flights/$fid',
        seed: (api) => seed(api, status: 'cancelled', request: 'rejected'),
      );
      expect(find.text('Sân từ chối yêu cầu.'), findsOneWidget);
      expect(find.text('Gửi lại yêu cầu'), findsNothing);
      expect(find.text('Gửi yêu cầu sân'), findsNothing);
      expect(find.text('Bạn có thể gửi lại hoặc liên hệ sân.'), findsNothing);
    });

    testWidgets('cancelled request: Host may send a new one', (tester) async {
      await pump(
        tester,
        initial: '/flights/$fid',
        seed: (api) => seed(api, request: 'cancelled'),
      );
      expect(find.text('Đã hủy yêu cầu'), findsWidgets);
      expect(find.text('Gửi lại yêu cầu'), findsOneWidget);
    });

    testWidgets(
      'proposal: Host takes the new time; Flight moves and is confirmed',
      (tester) async {
        final proposed = tee.add(const Duration(minutes: 40));
        final h = await pump(
          tester,
          initial: '/flights/$fid',
          seed: (api) => seed(
            api,
            status: 'ready',
            members: const [(FakeFlightApi.golfer, 'accepted')],
            request: 'change_requested',
            proposed: proposed,
            note: 'Khung 06:30 đã kín',
          ),
        );
        expect(find.text('Sân đề xuất 07:10 thay cho 06:30'), findsOneWidget);
        expect(find.text('“Khung 06:30 đã kín”'), findsOneWidget);
        expect(find.textContaining('Phản hồi lúc'), findsOneWidget);
        expect(find.text('Đang chờ Host trả lời giờ mới.'), findsNothing);

        await tapText(tester, 'Nhận giờ mới');
        expect(find.text('Nhận giờ mới?'), findsOneWidget);
        expect(
          find.text(
            'Giờ Flight sẽ đổi sang ${formatTeeTime(proposed, vi)}. '
            'Thành viên trong Flight sẽ được báo.',
          ),
          findsOneWidget,
        );
        expect(h.sent('POST', 'accept-proposal'), isEmpty);
        await tapText(tester, 'Nhận giờ mới');
        expect(h.sent('POST', 'accept-proposal'), hasLength(1));
        expect(h.sent('POST', 'decline-proposal'), isEmpty);
        expect(
          find.text('Đã nhận giờ mới. Thành viên sẽ được báo.'),
          findsOneWidget,
        );
        expect(find.text(formatTeeTime(proposed, vi)), findsOneWidget);
        expect(inTags(find.text('Sân đã xác nhận')), findsOneWidget);
        expect(find.text('Giờ sân đã xác nhận'), findsOneWidget);
        expect(find.text('Nhận giờ mới'), findsNothing);
      },
    );

    testWidgets('proposal: Host declines; request cancelled, may resend', (
      tester,
    ) async {
      final h = await pump(
        tester,
        initial: '/flights/$fid',
        seed: (api) => seed(
          api,
          request: 'change_requested',
          proposed: tee.add(const Duration(minutes: 40)),
        ),
      );
      await tapText(tester, 'Không nhận');
      expect(
        find.text('Yêu cầu bị hủy, bạn có thể gửi yêu cầu mới.'),
        findsOneWidget,
      );
      await tapText(tester, 'Không nhận giờ mới');
      expect(h.sent('POST', 'decline-proposal'), hasLength(1));
      expect(h.sent('POST', 'accept-proposal'), isEmpty);
      expect(
        find.text('Đã không nhận giờ mới. Yêu cầu sân đã hủy.'),
        findsOneWidget,
      );
      expect(find.text(formatTeeTime(tee, vi)), findsOneWidget);
      expect(find.text('Gửi lại yêu cầu'), findsOneWidget);
    });

    testWidgets('proposal on another day shows the dates; member waits', (
      tester,
    ) async {
      final proposed = tee.add(const Duration(days: 1, minutes: 30));
      await pump(
        tester,
        initial: '/flights/$fid',
        seed: (api) => seed(
          api,
          status: 'ready',
          members: member,
          request: 'change_requested',
          proposed: proposed,
          asHost: false,
        ),
      );
      expect(
        find.text('Sân đề xuất 07:00, 07/01 thay cho 06:30, 06/01'),
        findsOneWidget,
      );
      expect(find.text('Đang chờ Host trả lời giờ mới.'), findsOneWidget);
      expect(find.text('Nhận giờ mới'), findsNothing);
      expect(find.text('Không nhận'), findsNothing);
    });

    testWidgets('English strings', (tester) async {
      await pump(
        tester,
        initial: '/flights/$fid',
        locale: AppLocale.en,
        seed: (api) => seed(api),
      );
      expect(find.text('No course request sent'), findsOneWidget);
      expect(find.text('Send course request'), findsOneWidget);
      await tapText(tester, 'Send course request');
      expect(find.text('4 (1 so far)'), findsOneWidget);
    });
  });

  group('BR-06: "Full" and "Course confirmed" never share one tag', () {
    testWidgets('ready + pending: two separate tags, planned time', (
      tester,
    ) async {
      await pump(
        tester,
        initial: '/flights/$fid',
        seed: (api) => seed(
          api,
          status: 'ready',
          members: member,
          request: 'pending',
          asHost: false,
        ),
      );
      expect(inTags(find.byType(StatusTag)), findsNWidgets(2));
      expect(inTags(find.text('Đủ người')), findsOneWidget);
      expect(inTags(find.text('Chờ sân xác nhận')), findsOneWidget);
      expect(inTags(find.text('Sân đã xác nhận')), findsNothing);
      expect(find.text('Giờ dự kiến; sân chưa xác nhận'), findsOneWidget);
    });

    testWidgets('confirmed: one "Sân đã xác nhận" tag, confirmed time', (
      tester,
    ) async {
      await pump(
        tester,
        initial: '/flights/$fid',
        seed: (api) => seed(
          api,
          status: 'confirmed',
          members: member,
          request: 'confirmed',
          asHost: false,
        ),
      );
      expect(inTags(find.byType(StatusTag)), findsOneWidget);
      expect(inTags(find.text('Sân đã xác nhận')), findsOneWidget);
      expect(inTags(find.text('Đủ người')), findsNothing);
      expect(find.text('Giờ sân đã xác nhận'), findsOneWidget);
    });

    testWidgets('list card: ready + pending shows both tags', (tester) async {
      await pump(
        tester,
        seed: (api) => api.seedFlight(
          status: 'ready',
          members: member,
          courseRequestStatus: 'pending',
        ),
      );
      expect(inTags(find.text('Đủ người')), findsOneWidget);
      expect(inTags(find.text('Chờ sân xác nhận')), findsOneWidget);
    });
  });
}
