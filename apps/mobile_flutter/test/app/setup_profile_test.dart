import 'dart:convert';
import 'dart:io';

import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:flygolf/api/api_client.dart';
import 'package:flygolf/api/token_store.dart';
import 'package:flygolf/app/providers.dart';
import 'package:flygolf/app/screens/setup_profile.dart';
import 'package:flygolf/i18n/strings.g.dart';
import 'package:flygolf/profile/avatar_picker.dart';
import 'package:flygolf/storage/key_value_store.dart';
import 'package:flygolf/theme/theme.dart';
import 'package:material_ui/material_ui.dart';

import '../support/fake_adapter.dart';

const me = {
  'id': '00000000-0000-4000-8000-000000000001',
  'displayName': 'Nguyễn Văn An',
  'avatarUrl': null,
  'roles': ['golfer'],
  'profile': null,
};

const areas = {
  'items': [
    {
      'id': '00000000-0000-4000-8000-0000000000a1',
      'name': 'Long Biên',
      'city': 'Hà Nội',
    },
  ],
};

Future<FakeAdapter> pumpScreen(
  WidgetTester tester,
  PickedAvatar? picked,
) async {
  LocaleSettings.setLocaleSync(AppLocale.vi);
  final kv = MemoryKeyValueStore();
  await TokenStore(kv).set(
    const StoredTokens(accessToken: 'A', refreshToken: 'R', accessExpiresAt: 0),
  );
  final adapter = FakeAdapter((o) async {
    return switch ((o.method, o.path)) {
      ('GET', '/me') => (200, me),
      ('GET', '/areas') => (200, areas),
      ('POST', '/me/avatar') => (200, {'avatarUrl': '/uploads/a.jpg'}),
      ('PATCH', '/me/profile') => (
        200,
        {
          'areaId': areas['items']![0]['id'],
          'region': 'Long Biên',
          'handicap': null,
        },
      ),
      _ => (404, {'code': 'NOT_FOUND', 'message': ''}),
    };
  });
  await tester.pumpWidget(
    ProviderScope(
      overrides: [
        keyValueStoreProvider.overrideWithValue(kv),
        apiClientProvider.overrideWith(
          (ref) => ApiClient(
            baseUrl: 'http://api.test/api/v1',
            store: ref.watch(tokenStoreProvider),
            adapter: adapter,
          ),
        ),
        avatarPickerProvider.overrideWithValue((_) async => picked),
      ],
      child: TranslationProvider(
        child: MaterialApp(
          theme: buildTheme(),
          home: const SetupProfileScreen(),
        ),
      ),
    ),
  );
  await tester.pumpAndSettle();
  return adapter;
}

void main() {
  testWidgets('ảnh quá 2 MB báo lỗi, không giữ ảnh', (tester) async {
    await pumpScreen(
      tester,
      const PickedAvatar(
        path: '/x.jpg',
        bytes: maxAvatarBytes + 1,
        mimeType: 'image/jpeg',
      ),
    );
    await tester.tap(find.text('Chọn ảnh đại diện'));
    await tester.pumpAndSettle();
    expect(
      find.text('Ảnh tối đa 2 MB. Chọn ảnh khác hoặc cắt nhỏ hơn.'),
      findsOneWidget,
    );
    expect(find.text('Chọn ảnh đại diện'), findsOneWidget);
  });

  testWidgets('ảnh không phải JPG, PNG, WebP báo lỗi', (tester) async {
    await pumpScreen(
      tester,
      const PickedAvatar(path: '/x.gif', bytes: 10, mimeType: null),
    );
    await tester.tap(find.text('Chọn ảnh đại diện'));
    await tester.pumpAndSettle();
    expect(find.text('Chỉ nhận ảnh JPG, PNG hoặc WebP.'), findsOneWidget);
  });

  testWidgets('hủy khi chọn hoặc cắt ảnh thì không đổi gì', (tester) async {
    await pumpScreen(tester, null);
    await tester.tap(find.text('Chọn ảnh đại diện'));
    await tester.pumpAndSettle();
    expect(find.text('Chọn ảnh đại diện'), findsOneWidget);
    expect(find.textContaining('Ảnh tối đa'), findsNothing);
  });

  testWidgets('ảnh đã cắt tải lên trước, rồi lưu hồ sơ', (tester) async {
    final dir = (await tester.runAsync(
      () => Directory.systemTemp.createTemp('fg'),
    ))!;
    addTearDown(() => dir.deleteSync(recursive: true));
    final file = File('${dir.path}/crop.png');
    await tester.runAsync(
      () => file.writeAsBytes(
        base64Decode(
          'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII=',
        ),
      ),
    );
    final adapter = await pumpScreen(
      tester,
      PickedAvatar(path: file.path, bytes: 100, mimeType: 'image/jpeg'),
    );
    await tester.tap(find.text('Chọn ảnh đại diện'));
    await tester.pumpAndSettle();
    expect(find.text('Đổi ảnh'), findsOneWidget);

    await tester.tap(find.text('Long Biên'));
    await tester.pump();
    await tester.runAsync(() async {
      await tester.tap(find.text('Hoàn tất'));
      for (
        var i = 0;
        i < 50 && !adapter.requests.any((o) => o.path == '/me/profile');
        i++
      ) {
        await Future<void>.delayed(const Duration(milliseconds: 20));
      }
    });
    final paths = adapter.requests.map((o) => '${o.method} ${o.path}').toList();
    expect(
      paths.indexOf('POST /me/avatar'),
      lessThan(paths.indexOf('PATCH /me/profile')),
    );
  });
}
