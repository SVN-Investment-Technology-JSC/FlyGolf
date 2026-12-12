import 'package:flutter_riverpod/misc.dart';
import 'package:flygolf/api/api_client.dart';
import 'package:flygolf/api/token_store.dart';
import 'package:flygolf/app/providers.dart';
import 'package:flygolf/storage/key_value_store.dart';

import 'fake_adapter.dart';

/// Sample API data for the course screens, following docs/api/openapi.yaml.

String courseId(int n) =>
    '00000000-0000-4000-8000-${n.toString().padLeft(12, '0')}';

const areaLongBien = {
  'id': '00000000-0000-4000-8000-0000000000a1',
  'name': 'Long Biên',
  'city': 'Hà Nội',
};
const areaGoVap = {
  'id': '00000000-0000-4000-8000-0000000000a2',
  'name': 'Gò Vấp',
  'city': 'TP. Hồ Chí Minh',
};

Map<String, Object?> courseSummary(
  int n, {
  String? name,
  Map<String, Object?> area = areaLongBien,
  String status = 'active',
  bool maintenance = false,
  bool verified = true,
  int? price = 2500000,
  String? priceSource = 'partner',
}) => {
  'id': courseId(n),
  'name': name ?? 'Sân Golf $n',
  'area': area,
  'address': 'Phúc Lợi, Long Biên, Hà Nội',
  'holes': 18,
  'coverPhotoUrl': null,
  'operatingStatus': status,
  'statusUpdatedAt': '2026-12-01T01:00:00Z',
  'maintenanceActive': maintenance,
  'partnerVerified': verified,
  'priceFromVnd': price,
  'priceUpdatedAt': price == null ? null : '2026-12-02T02:15:00Z',
  'priceSource': price == null ? null : priceSource,
};

Map<String, Object?> page(
  List<Map<String, Object?>> items, {
  int? total,
  int p = 1,
}) => {
  'page': p,
  'pageSize': 20,
  'total': total ?? items.length,
  'items': items,
};

Map<String, Object?> courseDetail(
  int n, {
  String status = 'active',
  bool verified = true,
  String? statusNote,
  List<Map<String, Object?>> maintenance = const [],
  List<Map<String, Object?>>? configs,
  List<String> photos = const [],
}) => {
  ...courseSummary(
    n,
    status: status,
    verified: verified,
    maintenance: maintenance.isNotEmpty,
    priceSource: verified ? 'partner' : 'admin',
  ),
  'photos': photos,
  'latitude': 21.0472,
  'longitude': 105.8853,
  'contactPhone': '024 3123 4567',
  'openingHours': [
    {
      'weekdays': [1, 2, 3, 4, 5, 6, 7],
      'opensAt': '05:30',
      'closesAt': '18:00',
    },
  ],
  'intakeWindows': [
    {
      'weekdays': [1, 2, 3, 4, 5],
      'opensAt': '06:00',
      'closesAt': '14:00',
    },
    {
      'weekdays': [6, 7],
      'opensAt': '05:30',
      'closesAt': '12:00',
    },
  ],
  'statusSource': verified ? 'partner' : 'admin',
  'statusNote': statusNote,
  'maintenanceNotices': maintenance,
  'audienceConfigs':
      configs ??
      [
        {
          'audience': 'single_join',
          'minPlayers': 2,
          'maxPlayers': 4,
          'eligibilityText': 'Handicap dưới 36',
          'referencePricePerPersonVnd': 2500000,
          'cancellationPolicyText': 'Báo sân trước 24 giờ.',
          'updatedAt': '2026-12-02T02:15:00Z',
          'source': 'partner',
        },
        {
          'audience': 'full_group',
          'minPlayers': 4,
          'maxPlayers': 4,
          'eligibilityText': null,
          'referencePricePerPersonVnd': 2300000,
          'cancellationPolicyText': null,
          'updatedAt': '2026-12-02T02:15:00Z',
          'source': 'platform_default',
        },
        {
          'audience': 'team',
          'minPlayers': 8,
          'maxPlayers': 40,
          'eligibilityText': null,
          'referencePricePerPersonVnd': null,
          'cancellationPolicyText': null,
          'updatedAt': '2026-12-02T02:15:00Z',
          'source': 'platform_default',
        },
      ],
};

/// Provider overrides that send API calls to [adapter], already signed in.
Future<List<Override>> apiOverrides(FakeAdapter adapter) async {
  final kv = MemoryKeyValueStore();
  await TokenStore(kv).set(
    const StoredTokens(accessToken: 'A', refreshToken: 'R', accessExpiresAt: 0),
  );
  return [
    keyValueStoreProvider.overrideWithValue(kv),
    apiClientProvider.overrideWith(
      (ref) => ApiClient(
        baseUrl: 'http://api.test/api/v1',
        store: ref.watch(tokenStoreProvider),
        adapter: adapter,
      ),
    ),
  ];
}
