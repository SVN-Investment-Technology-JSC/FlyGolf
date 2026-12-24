import 'dart:async';

import 'package:firebase_core/firebase_core.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:flygolf/api/generated/fly_golf_api.dart';
import 'package:flygolf/auth/session.dart';
import 'package:flygolf/push/push.dart';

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
}
