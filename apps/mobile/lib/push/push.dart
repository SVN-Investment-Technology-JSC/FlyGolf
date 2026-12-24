import 'dart:async';
import 'dart:io' show Platform;

import 'package:firebase_core/firebase_core.dart';
import 'package:firebase_messaging/firebase_messaging.dart';
import 'package:flutter/foundation.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../auth/session.dart';
import '../auth/status.dart';

/// Firebase settings for one platform, passed at build time (tracker EP1.6, decision 0006):
///
/// ```sh
/// fvm flutter run --dart-define-from-file=firebase.json
/// ```
///
/// `firebase.json` (not committed) holds `FIREBASE_PROJECT_ID`, `FIREBASE_SENDER_ID`,
/// `FIREBASE_ANDROID_API_KEY`, `FIREBASE_ANDROID_APP_ID`, `FIREBASE_IOS_API_KEY` and
/// `FIREBASE_IOS_APP_ID`, copied from the Firebase console (Project settings → Your apps).
/// Without them push is off and the app runs as before.
class FirebaseConfig {
  const FirebaseConfig({
    required this.projectId,
    required this.senderId,
    required this.apiKey,
    required this.appId,
    this.iosBundleId,
  });

  final String projectId;
  final String senderId;
  final String apiKey;
  final String appId;
  final String? iosBundleId;

  FirebaseOptions toOptions() => FirebaseOptions(
    apiKey: apiKey,
    appId: appId,
    messagingSenderId: senderId,
    projectId: projectId,
    iosBundleId: iosBundleId,
  );
}

const iosBundleId = 'vn.flygolf.app';

/// Reads the build-time settings for the current platform; `null` when any is missing.
FirebaseConfig? firebaseConfigFromEnvironment({
  String projectId = const String.fromEnvironment('FIREBASE_PROJECT_ID'),
  String senderId = const String.fromEnvironment('FIREBASE_SENDER_ID'),
  String androidApiKey = const String.fromEnvironment(
    'FIREBASE_ANDROID_API_KEY',
  ),
  String androidAppId = const String.fromEnvironment('FIREBASE_ANDROID_APP_ID'),
  String iosApiKey = const String.fromEnvironment('FIREBASE_IOS_API_KEY'),
  String iosAppId = const String.fromEnvironment('FIREBASE_IOS_APP_ID'),
  bool? isAndroid,
}) {
  final android = isAndroid ?? Platform.isAndroid;
  final apiKey = (android ? androidApiKey : iosApiKey).trim();
  final appId = (android ? androidAppId : iosAppId).trim();
  final values = [projectId.trim(), senderId.trim(), apiKey, appId];
  if (values.any((v) => v.isEmpty)) return null;
  // The iOS SDK aborts the app (a native exception Dart cannot catch) when these are malformed,
  // so a bad value turns push off instead of crashing at launch.
  final platform = android ? 'android' : 'ios';
  if (!RegExp(r'^AIza[0-9A-Za-z_-]{35}$').hasMatch(apiKey) ||
      !RegExp('^\\d+:${RegExp.escape(values[1])}:$platform:[0-9a-f]+\$')
          .hasMatch(appId)) {
    debugPrint('Push disabled: Firebase API key or app id is malformed');
    return null;
  }
  return FirebaseConfig(
    projectId: values[0],
    senderId: values[1],
    apiKey: apiKey,
    appId: appId,
    iosBundleId: android ? null : iosBundleId,
  );
}

/// Starts Firebase before the first screen when it is configured. Returns whether push is on.
/// A failure only turns push off: the app must still open.
Future<bool> initPush({
  FirebaseConfig? config,
  Future<void> Function(FirebaseOptions options)? initialize,
}) async {
  final c = config ?? firebaseConfigFromEnvironment();
  if (c == null) return false;
  try {
    await (initialize ?? (o) => Firebase.initializeApp(options: o))(
      c.toOptions(),
    );
    return true;
  } catch (e) {
    debugPrint('Push disabled: Firebase did not start ($e)');
    return false;
  }
}

/// The part of Firebase Messaging the app uses, so tests can replace it.
///
/// Uses the FCM registration token, which the API contract (0002-S4, 0006) and the server's
/// FCM HTTP v1 send expect. firebase_messaging 17 marks `getToken` deprecated in favour of the
/// Firebase Installation ID (`register`/`onRegistered`), but that needs an extra opt-in flag and a
/// different server send; switch only together with SE1 (T16).
abstract class PushMessaging {
  Future<bool> requestPermission();
  Future<String?> getToken();
  Stream<String> get onTokenRefresh;
}

class FirebasePushMessaging implements PushMessaging {
  FirebasePushMessaging([FirebaseMessaging? messaging])
    : _m = messaging ?? FirebaseMessaging.instance;

  final FirebaseMessaging _m;

  @override
  Future<bool> requestPermission() async {
    final s = await _m.requestPermission();
    return s.authorizationStatus == AuthorizationStatus.authorized ||
        s.authorizationStatus == AuthorizationStatus.provisional;
  }

  @override
  // ignore: deprecated_member_use
  Future<String?> getToken() => _m.getToken();

  @override
  // ignore: deprecated_member_use
  Stream<String> get onTokenRefresh => _m.onTokenRefresh;
}

enum PushStatus { off, denied, ready, failed }

class PushState {
  const PushState(this.status, [this.token]);

  final PushStatus status;
  final String? token;
}

/// Whether Firebase started; set from `main` with an override.
final pushEnabledProvider = Provider<bool>((ref) => false);

final pushMessagingProvider = Provider<PushMessaging>(
  (ref) => FirebasePushMessaging(),
);

/// How long to wait for Firebase to return a token before giving up for this run.
const tokenTimeout = Duration(seconds: 20);

/// FCM token of this device once the user is signed in.
///
/// For the development build it only asks for permission and logs the token, so a test message
/// can be sent from the Firebase console. Registering it with the API (`POST /me/devices`, T16)
/// and choosing when to ask for permission belong to T18.
final pushTokenProvider = FutureProvider<PushState>((ref) async {
  if (!ref.watch(pushEnabledProvider)) return const PushState(PushStatus.off);
  final signedIn =
      ref.watch(sessionProvider.select((s) => s.status)) ==
      SessionStatus.signedIn;
  if (!signedIn) return const PushState(PushStatus.off);

  final messaging = ref.watch(pushMessagingProvider);
  try {
    if (!await messaging.requestPermission()) {
      return const PushState(PushStatus.denied);
    }
    final token = await messaging.getToken().timeout(tokenTimeout);
    if (token == null) return const PushState(PushStatus.failed);
    final sub = messaging.onTokenRefresh.listen((_) => ref.invalidateSelf());
    ref.onDispose(sub.cancel);
    if (kDebugMode) debugPrint('FCM token: $token');
    return PushState(PushStatus.ready, token);
  } catch (e) {
    // No Google Play services, no APNs entitlement, no network: push stays off for this run.
    debugPrint('Push unavailable: $e');
    return const PushState(PushStatus.failed);
  }
});
