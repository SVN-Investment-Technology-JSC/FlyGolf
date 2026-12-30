import 'dart:async';

import 'package:firebase_core/firebase_core.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:flygolf/api/generated/fly_golf_api.dart';
import 'package:flygolf/auth/session.dart';
import 'package:flygolf/notifications/notifications.dart';
import 'package:flygolf/push/push.dart';

import '../support/courses_fixture.dart';
import '../support/fake_adapter.dart';

// Signed in without a golfer profile step: a partner account.
final signedIn = SessionState(
  loading: false,
  me: Me.fromJson(const {
    'id': '00000000-0000-4000-8000-000000000001',
    'displayName': 'An',
    'avatarUrl': null,
    'roles': ['partner'],
    'profile': null,
  }),
);

class FixedSession extends SessionController {
  FixedSession(this.initial);
  final SessionState initial;

  @override
  SessionState build() => initial;

  void set(SessionState s) => state = s;
}

class FakeMessaging implements PushMessaging {
  FakeMessaging({this.allow = true, this.tokenError, this.token = 'token-1'});

  final bool allow;
  final Object? tokenError;
  String? token;
  final _refresh = StreamController<String>.broadcast();
  int permissionRequests = 0;
  int tokenReads = 0;

  void refresh(String t) {
    token = t;
    _refresh.add(t);
  }

  @override
  Future<bool> requestPermission() async {
    permissionRequests++;
    return allow;
  }

  @override
  Future<String?> getToken() async {
    tokenReads++;
    if (tokenError != null) throw tokenError!;
    return token;
  }

  @override
  Stream<String> get onTokenRefresh => _refresh.stream;

  final messages = StreamController<Map<String, String>>.broadcast();
  final opened = StreamController<Map<String, String>>.broadcast();
  Map<String, String>? initial;

  @override
  Stream<Map<String, String>> get onMessage => messages.stream;

  @override
  Stream<Map<String, String>> get onMessageOpenedApp => opened.stream;

  @override
  Future<Map<String, String>?> getInitialMessage() async => initial;
}

ProviderContainer make({
  required bool enabled,
  required SessionState session,
  required FakeMessaging messaging,
}) {
  final c = ProviderContainer(
    overrides: [
      pushEnabledProvider.overrideWithValue(enabled),
      pushMessagingProvider.overrideWithValue(messaging),
      sessionProvider.overrideWith(() => FixedSession(session)),
    ],
  );
  addTearDown(c.dispose);
  return c;
}

void main() {
  group('firebaseConfigFromEnvironment', () {
    const androidKey = 'AIzaSyA0000000000000000000000000000000a';
    const iosKey = 'AIzaSyI0000000000000000000000000000000i';
    const androidApp = '1:123456789012:android:0123456789abcdef';
    const iosApp = '1:123456789012:ios:fedcba9876543210';

    FirebaseConfig? read({
      bool android = true,
      String androidApiKey = androidKey,
      String iosApiKey = iosKey,
      String androidAppId = androidApp,
      String iosAppId = iosApp,
    }) => firebaseConfigFromEnvironment(
      projectId: ' flygolf-dev ',
      senderId: '123456789012',
      androidApiKey: androidApiKey,
      androidAppId: androidAppId,
      iosApiKey: iosApiKey,
      iosAppId: iosAppId,
      isAndroid: android,
    );

    test('picks the platform keys and trims values', () {
      final a = read()!;
      expect(
        (a.projectId, a.apiKey, a.appId, a.iosBundleId),
        ('flygolf-dev', androidKey, androidApp, null),
      );
      final i = read(android: false)!;
      expect(
        (i.apiKey, i.appId, i.iosBundleId),
        (iosKey, iosApp, 'vn.flygolf.app'),
      );
      expect(i.toOptions().messagingSenderId, '123456789012');
    });

    test('any missing value turns push off; the default build has none', () {
      expect(read(android: false, iosAppId: ' '), isNull);
      expect(firebaseConfigFromEnvironment(isAndroid: true), isNull);
    });

    test('malformed values turn push off instead of crashing iOS', () {
      // 38 characters: the iOS SDK aborts on it.
      expect(read(android: false, iosApiKey: iosKey.substring(1)), isNull);
      expect(read(androidApiKey: 'not-a-key'), isNull);
      // App id of the other platform, or of another project.
      expect(read(android: false, iosAppId: androidApp), isNull);
      expect(read(androidAppId: '1:999:android:0123456789abcdef'), isNull);
      // Only the current platform's values matter.
      expect(read(iosApiKey: 'bad'), isNotNull);
    });
  });

  group('initPush', () {
    const config = FirebaseConfig(
      projectId: 'p',
      senderId: 's',
      apiKey: 'k',
      appId: 'a',
    );

    test('without settings Firebase is never started', () async {
      var calls = 0;
      expect(await initPush(initialize: (_) async => calls++), isFalse);
      expect(calls, 0);
    });

    test('starts Firebase with the settings', () async {
      FirebaseOptions? got;
      expect(
        await initPush(config: config, initialize: (o) async => got = o),
        isTrue,
      );
      expect(got?.projectId, 'p');
    });

    test('a Firebase failure only turns push off', () async {
      expect(
        await initPush(
          config: config,
          initialize: (_) async => throw Exception('bad config'),
        ),
        isFalse,
      );
    });
  });

  group('pushTokenProvider', () {
    test('push off: no permission prompt', () async {
      final m = FakeMessaging();
      final c = make(enabled: false, session: signedIn, messaging: m);
      expect((await c.read(pushTokenProvider.future)).status, PushStatus.off);
      expect(m.permissionRequests, 0);
    });

    test('signed out: no permission prompt until sign in', () async {
      final m = FakeMessaging();
      final c = make(
        enabled: true,
        session: const SessionState(loading: false),
        messaging: m,
      );
      final sub = c.listen(pushTokenProvider, (_, _) {});
      addTearDown(sub.close);
      expect((await c.read(pushTokenProvider.future)).status, PushStatus.off);
      expect(m.permissionRequests, 0);

      (c.read(sessionProvider.notifier) as FixedSession).set(signedIn);
      final s = await c.read(pushTokenProvider.future);
      expect((s.status, s.token), (PushStatus.ready, 'token-1'));
      expect(m.permissionRequests, 1);
    });

    test('permission denied: does not register', () async {
      final m = FakeMessaging(allow: false);
      final c = make(enabled: true, session: signedIn, messaging: m);
      expect(
        (await c.read(pushTokenProvider.future)).status,
        PushStatus.denied,
      );
      expect(m.tokenReads, 0);
    });

    test('token error: failed, app keeps working', () async {
      final m = FakeMessaging(tokenError: Exception('no Play services'));
      final c = make(enabled: true, session: signedIn, messaging: m);
      expect(
        (await c.read(pushTokenProvider.future)).status,
        PushStatus.failed,
      );
    });

    test('no token from Firebase: failed', () async {
      final m = FakeMessaging(token: null);
      final c = make(enabled: true, session: signedIn, messaging: m);
      expect(
        (await c.read(pushTokenProvider.future)).status,
        PushStatus.failed,
      );
    });

    test('a refreshed token updates the state', () async {
      final m = FakeMessaging();
      final c = make(enabled: true, session: signedIn, messaging: m);
      final sub = c.listen(pushTokenProvider, (_, _) {});
      addTearDown(sub.close);
      expect((await c.read(pushTokenProvider.future)).token, 'token-1');
      m.refresh('token-2');
      await Future<void>.delayed(Duration.zero);
      expect((await c.read(pushTokenProvider.future)).token, 'token-2');
      expect(m.tokenReads, 2);
    });

    test('signing out drops the token', () async {
      final m = FakeMessaging();
      final c = make(enabled: true, session: signedIn, messaging: m);
      final sub = c.listen(pushTokenProvider, (_, _) {});
      addTearDown(sub.close);
      expect((await c.read(pushTokenProvider.future)).token, 'token-1');
      (c.read(sessionProvider.notifier) as FixedSession).set(
        const SessionState(loading: false),
      );
      final s = await c.read(pushTokenProvider.future);
      expect((s.status, s.token), (PushStatus.off, null));
    });
  });

  group('pushRegistrationProvider (T18.S6)', () {
    const me = {
      'id': '00000000-0000-4000-8000-000000000001',
      'displayName': 'An',
      'avatarUrl': null,
      'roles': ['partner'],
      'profile': null,
    };

    /// Real session (boots with `GET /me`) on a fake API; records the calls in order.
    Future<(ProviderContainer, List<String>, List<String>)> boot(
      FakeMessaging m, {
      bool failRegister = false,
    }) async {
      final calls = <String>[];
      final opened = <String>[];
      final adapter = FakeAdapter((o) async {
        final path = Uri.parse(o.path).path.replaceFirst('/api/v1', '');
        calls.add('${o.method} $path');
        return switch ((o.method, path)) {
          ('GET', '/me') => (200, me),
          ('POST', '/me/devices') when failRegister => (
            500,
            {'code': 'INTERNAL_ERROR', 'message': ''},
          ),
          ('POST', '/me/devices') => (204, null),
          ('GET', '/notifications') => (
            200,
            {
              'page': 1,
              'pageSize': 20,
              'total': 0,
              'unreadCount': 0,
              'items': <Object>[],
            },
          ),
          _ => (204, null),
        };
      });
      final c = ProviderContainer(
        overrides: [
          ...await apiOverrides(adapter),
          pushEnabledProvider.overrideWithValue(true),
          pushMessagingProvider.overrideWithValue(m),
          pushOpenProvider.overrideWithValue(opened.add),
        ],
      );
      addTearDown(c.dispose);
      final sub = c.listen(pushRegistrationProvider, (_, _) {});
      addTearDown(sub.close);
      c.read(sessionProvider);
      await pumpEventQueue();
      return (c, calls, opened);
    }

    test('UI-20: registers the token once, with the platform', () async {
      final m = FakeMessaging();
      final (c, calls, _) = await boot(m);
      expect(calls.where((x) => x == 'POST /me/devices'), hasLength(1));
      expect(c.read(pushDeviceProvider), 'token-1');
    });

    test('a refreshed token is registered too', () async {
      final m = FakeMessaging();
      final (c, calls, _) = await boot(m);
      m.refresh('token-2');
      await pumpEventQueue();
      expect(calls.where((x) => x == 'POST /me/devices'), hasLength(2));
      expect(c.read(pushDeviceProvider), 'token-2');
    });

    test('UI-20: sign-out removes the token before logging out', () async {
      final m = FakeMessaging();
      final (c, calls, _) = await boot(m);
      await c.read(sessionProvider.notifier).signOut();
      final i = calls.indexOf('DELETE /me/devices/token-1');
      expect(i, isNonNegative);
      expect(i, lessThan(calls.indexOf('POST /auth/logout')));
      expect(c.read(pushDeviceProvider), isNull);
    });

    test('a failed registration does not break the app', () async {
      final m = FakeMessaging();
      final (c, calls, _) = await boot(m, failRegister: true);
      expect(c.read(pushDeviceProvider), isNull);
      // Nothing registered: sign-out has nothing to remove.
      await c.read(sessionProvider.notifier).signOut();
      expect(calls.any((x) => x.startsWith('DELETE /me/devices')), isFalse);
    });

    test('UI-21: push off: no device calls', () async {
      final calls = <String>[];
      final adapter = FakeAdapter((o) async {
        calls.add('${o.method} ${o.path}');
        return (200, me);
      });
      final c = ProviderContainer(
        overrides: [
          ...await apiOverrides(adapter),
          pushMessagingProvider.overrideWithValue(FakeMessaging()),
        ],
      );
      addTearDown(c.dispose);
      c.listen(pushRegistrationProvider, (_, _) {});
      c.read(sessionProvider);
      await pumpEventQueue();
      expect(calls.any((x) => x.contains('/me/devices')), isFalse);
    });

    test(
      'a push while open refreshes the inbox; a tapped one opens its Flight',
      () async {
        final m = FakeMessaging()
          ..initial = {'type': 'member_accepted', 'flightId': 'f1'};
        final (c, calls, opened) = await boot(m);
        expect(opened, ['/notifications/flights/f1']);
        c.listen(notificationsProvider, (_, _) {});
        await pumpEventQueue();
        final before = calls.where((x) => x == 'GET /notifications').length;
        m.messages.add({'type': 'member_requested', 'flightId': 'f2'});
        await pumpEventQueue();
        expect(
          calls.where((x) => x == 'GET /notifications').length,
          before + 1,
        );
        m.opened.add({'type': 'recruitment_expired'});
        await pumpEventQueue();
        expect(opened.last, '/notifications');
      },
    );
  });
}
