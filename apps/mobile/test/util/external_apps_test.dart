import 'package:flutter/foundation.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:flygolf/util/external_apps.dart';

void main() {
  const lat = 21.0472, lng = 105.8853, name = 'Sân Golf Long Biên';

  test('BE-16: iOS opens Apple Maps first, then Google Maps', () {
    final uris = directionsUris(
      latitude: lat,
      longitude: lng,
      name: name,
      platform: TargetPlatform.iOS,
    );
    expect(uris.first.host, 'maps.apple.com');
    expect(uris.first.queryParameters, {'ll': '$lat,$lng', 'q': name});
    expect(uris.first.toString(), contains('S%C3%A2n+Golf+Long+Bi%C3%AAn'));
    expect(uris.last.host, 'www.google.com');
    expect(uris.last.queryParameters['query'], '$lat,$lng');
  });

  test('BE-16: Android opens geo: first, then Google Maps', () {
    final uris = directionsUris(
      latitude: lat,
      longitude: lng,
      name: name,
      platform: TargetPlatform.android,
    );
    expect(uris.first.scheme, 'geo');
    expect(uris.first.path, '$lat,$lng');
    expect(uris.first.queryParameters['q'], '$lat,$lng($name)');
    expect(uris.last.host, 'www.google.com');
  });

  test('tel: keeps digits and a leading plus', () {
    expect(phoneUri('024 3123.4567').toString(), 'tel:02431234567');
    expect(phoneUri('+84 912 345 678').toString(), 'tel:+84912345678');
  });

  test('launchFirst stops at the first link that opens', () async {
    final tried = <Uri>[];
    final ok = await launchFirst(
      (u) async {
        tried.add(u);
        return u.scheme == 'https';
      },
      [
        Uri.parse('geo:1,2'),
        Uri.parse('https://a.test'),
        Uri.parse('https://b.test'),
      ],
    );
    expect(ok, isTrue);
    expect(tried.length, 2);
    expect(
      await launchFirst((_) async => false, [Uri.parse('geo:1,2')]),
      isFalse,
    );
  });
}
