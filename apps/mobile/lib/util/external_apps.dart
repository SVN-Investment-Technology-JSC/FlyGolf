import 'package:flutter/foundation.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:url_launcher/url_launcher.dart';

/// Links that open a maps app at the course (FR-11: no map inside the app), most preferred first.
/// iOS: Apple Maps, then Google Maps on the web. Android: any maps app through `geo:`, then Google Maps.
List<Uri> directionsUris({
  required double latitude,
  required double longitude,
  required String name,
  required TargetPlatform platform,
}) {
  final ll = '$latitude,$longitude';
  final google = Uri.https('www.google.com', '/maps/search/', {
    'api': '1',
    'query': ll,
  });
  if (platform == TargetPlatform.iOS) {
    return [
      Uri.https('maps.apple.com', '/', {'ll': ll, 'q': name}),
      google,
    ];
  }
  return [
    Uri(scheme: 'geo', path: ll, queryParameters: {'q': '$ll($name)'}),
    google,
  ];
}

/// `tel:` link with spaces and dots removed, keeping a leading `+`.
Uri phoneUri(String phone) =>
    Uri(scheme: 'tel', path: phone.replaceAll(RegExp(r'[^0-9+]'), ''));

/// Opens a link in another app. Returns false when no app can handle it.
typedef ExternalLauncher = Future<bool> Function(Uri uri);

Future<bool> _launch(Uri uri) async {
  try {
    return await launchUrl(uri, mode: LaunchMode.externalApplication);
  } catch (_) {
    return false;
  }
}

/// Overridden in tests to record the links instead of opening apps.
final externalLauncherProvider = Provider<ExternalLauncher>((ref) => _launch);

/// Tries each link in order until one opens.
Future<bool> launchFirst(ExternalLauncher launch, List<Uri> uris) async {
  for (final uri in uris) {
    if (await launch(uri)) return true;
  }
  return false;
}
