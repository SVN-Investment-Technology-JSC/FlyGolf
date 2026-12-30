import 'dart:convert';

import 'package:dio/dio.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:flygolf/api/generated/fly_golf_api.dart';
import 'package:flygolf/app/screens/tabs/profile.dart';
import 'package:flygolf/auth/session.dart';
import 'package:flygolf/i18n/strings.g.dart';
import 'package:flygolf/moderation/blocked_users_screen.dart';
import 'package:flygolf/theme/theme.dart';
import 'package:go_router/go_router.dart';
import 'package:material_ui/material_ui.dart';

import '../support/courses_fixture.dart';
import '../support/fake_adapter.dart';
import '../support/fake_flight_api.dart';

Map<String, Object?> _meJson(bool share) => {
  'id': FakeFlightApi.golfer.id,
  'displayName': 'Golfer Lan',
  'avatarUrl': null,
  'roles': ['golfer'],
  'phoneShareConsent': share,
  'profile': {
    'areaId': null,
    'region': 'TP.HCM',
    'handicap': 18,
    'phoneShareConsent': share,
  },
};

class _Session extends SessionController {
  _Session(this.share);

  final bool share;

  @override
  SessionState build() {
    super.build();
    return SessionState(loading: false, me: Me.fromJson(_meJson(share)));
  }
}

class Harness {
  Harness(this.api, this.profilePatches);

  final FakeFlightApi api;
  final List<Map<String, Object?>> profilePatches;
}

Future<Harness> pump(
  WidgetTester tester, {
  String initial = '/profile',
  bool share = false,
  bool failPatch = false,
  void Function(FakeFlightApi api)? seed,
}) async {
  LocaleSettings.setLocaleSync(AppLocale.vi);
  tester.view.physicalSize = const Size(1200, 3000);
  tester.view.devicePixelRatio = 3;
  addTearDown(tester.view.reset);
  var current = share;
  final patches = <Map<String, Object?>>[];
  final api = FakeFlightApi(
    fallback: (RequestOptions o) async {
      final path = Uri.parse(o.path).path;
      if (o.method == 'PATCH' && path.endsWith('/me/profile')) {
        if (failPatch) return (500, {'code': 'INTERNAL_ERROR', 'message': ''});
        final body = (jsonDecode(o.data as String) as Map)
            .cast<String, Object?>();
        patches.add(body);
        current = body['phoneShareConsent'] as bool? ?? current;
        return (200, _meJson(current)['profile']);
      }
      if (o.method == 'GET' && path.endsWith('/me')) {
        return (200, _meJson(current));
      }
      return (404, {'code': 'NOT_FOUND', 'message': ''});
    },
  );
  seed?.call(api);
  final router = GoRouter(
    initialLocation: initial,
    routes: [
      GoRoute(
        path: '/profile',
        builder: (_, _) => const ProfileScreen(),
        routes: [
          GoRoute(
            path: 'blocked',
            builder: (_, _) => const BlockedUsersScreen(),
          ),
        ],
      ),
    ],
  );
  await tester.pumpWidget(
    ProviderScope(
      overrides: [
        ...await apiOverrides(FakeAdapter(api.handle)),
        sessionProvider.overrideWith(() => _Session(share)),
      ],
      child: TranslationProvider(
        child: MaterialApp.router(theme: buildTheme(), routerConfig: router),
      ),
    ),
  );
  await tester.pumpAndSettle();
  return Harness(api, patches);
}

void main() {
  final vi = AppLocale.vi.buildSync();

  group('Chia sẻ số điện thoại (T18.S7)', () {
    testWidgets('UI-15: turning it on saves phoneShareConsent', (tester) async {
      final h = await pump(tester);
      final toggle = find.byKey(const ValueKey('share-phone'));
      expect(tester.widget<Switch>(toggle).value, isFalse);
      await tester.tap(toggle);
      await tester.pumpAndSettle();
      expect(h.profilePatches.single, {'phoneShareConsent': true});
      expect(tester.widget<Switch>(toggle).value, isTrue);
    });

    testWidgets('UI-15: a failed save goes back and says why', (tester) async {
      await pump(tester, share: true, failPatch: true);
      final toggle = find.byKey(const ValueKey('share-phone'));
      await tester.tap(toggle);
      await tester.pumpAndSettle();
      expect(tester.widget<Switch>(toggle).value, isTrue);
      expect(find.byType(SnackBar), findsOneWidget);
    });
  });

  group('Người đã chặn (T18.S7)', () {
    testWidgets('UI-14: empty list says so', (tester) async {
      await pump(tester, initial: '/profile/blocked');
      expect(find.text(vi.moderation.blockedEmptyTitle), findsOneWidget);
    });

    testWidgets('UI-14: Profile opens the list; unblock after confirming', (
      tester,
    ) async {
      final h = await pump(
        tester,
        seed: (api) =>
            api.blocks.add((FakeFlightApi.golfer.id, FakeFlightApi.host.id)),
      );
      await tester.tap(find.byKey(const ValueKey('open-blocked')));
      await tester.pumpAndSettle();
      expect(find.text('Host Minh'), findsOneWidget);
      await tester.tap(
        find.byKey(ValueKey('unblock-${FakeFlightApi.host.id}')),
      );
      await tester.pumpAndSettle();
      expect(find.text(vi.moderation.unblockBody), findsOneWidget);
      await tester.tap(find.byKey(const ValueKey('confirm-unblock')));
      await tester.pumpAndSettle();
      expect(h.api.blocks, isEmpty);
      expect(find.text(vi.moderation.blockedEmptyTitle), findsOneWidget);
    });
  });
}
