import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../api/api_client.dart';
import '../api/config.dart';
import '../api/token_store.dart';
import '../storage/key_value_store.dart';

/// On-device store; tests replace it with `MemoryKeyValueStore` via `overrideWithValue`.
final keyValueStoreProvider = Provider<KeyValueStore>(
  (ref) => const SecureKeyValueStore(),
);

final apiUrlProvider = Provider<String>((ref) => resolveApiUrl());

final tokenStoreProvider = Provider<TokenStore>(
  (ref) => TokenStore(ref.watch(keyValueStoreProvider)),
);

final apiClientProvider = Provider<ApiClient>(
  (ref) => ApiClient(
    baseUrl: ref.watch(apiUrlProvider),
    store: ref.watch(tokenStoreProvider),
  ),
);
