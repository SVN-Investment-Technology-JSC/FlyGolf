import 'dart:async';

import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:flygolf/courses/courses.dart';

import '../support/courses_fixture.dart';
import '../support/fake_adapter.dart';

Future<ProviderContainer> container(FakeAdapter adapter) async {
  final c = ProviderContainer(overrides: await apiOverrides(adapter));
  addTearDown(c.dispose);
  // Keep the auto-dispose provider alive during the test.
  c.listen(courseSearchProvider, (_, _) {});
  return c;
}

/// Waits until the first page has answered (or 1 s passed).
Future<void> loaded(ProviderContainer c) async {
  for (var i = 0; i < 100 && c.read(courseSearchProvider).loading; i++) {
    await settle(10);
  }
}

Future<void> settle([int ms = 20]) =>
    Future<void>.delayed(Duration(milliseconds: ms));

List<String> courseCalls(FakeAdapter a) => [
  for (final r in a.requests)
    if (r.path == '/courses')
      Uri(queryParameters: r.queryParameters.map((k, v) => MapEntry(k, '$v')))
          .query,
];

void main() {
  test('first page loads with page=1, pageSize=20', () async {
    final a = FakeAdapter(
      (o) async => (200, page([courseSummary(1), courseSummary(2)])),
    );
    final c = await container(a);
    expect(c.read(courseSearchProvider).loading, isTrue);
    await loaded(c);
    final s = c.read(courseSearchProvider);
    expect(s.loading, isFalse);
    expect(s.items.length, 2);
    expect(s.hasMore, isFalse);
    expect(courseCalls(a), ['page=1&pageSize=20']);
  });

  test('BE-12: typing waits 300 ms and sends only the last text', () async {
    final a = FakeAdapter((o) async => (200, page([courseSummary(1)])));
    final c = await container(a);
    await loaded(c);
    final n = c.read(courseSearchProvider.notifier);
    n.setQuery('lo');
    await settle(100);
    n.setQuery('lon');
    await settle(100);
    n.setQuery(' long ');
    await settle(350);
    expect(courseCalls(a).skip(1).toList(), ['q=long&page=1&pageSize=20']);
    expect(c.read(courseSearchProvider).query, 'long');
  });

  test('BE-13: a late answer to an older search is dropped', () async {
    final slow = Completer<void>();
    final a = FakeAdapter((o) async {
      if (o.queryParameters['areaId'] == areaLongBien['id']) {
        await slow.future;
        return (200, page([courseSummary(1, name: 'Old')]));
      }
      return (200, page([courseSummary(2, name: 'New', area: areaGoVap)]));
    });
    final c = await container(a);
    await loaded(c);
    final n = c.read(courseSearchProvider.notifier);
    n.setArea(areaLongBien['id'] as String);
    await settle();
    n.setArea(areaGoVap['id'] as String);
    await settle();
    slow.complete();
    await settle();
    final s = c.read(courseSearchProvider);
    expect(s.areaId, areaGoVap['id']);
    expect(s.items.single.name, 'New');
  });

  test('BE-14: loads more pages until total, never twice at once', () async {
    final a = FakeAdapter((o) async {
      final p = o.queryParameters['page'] as int;
      await settle(10);
      final count = p < 3 ? 20 : 5;
      return (
        200,
        page(
          [for (var i = 0; i < count; i++) courseSummary(p * 100 + i)],
          total: 45,
          p: p,
        ),
      );
    });
    final c = await container(a);
    await loaded(c);
    final n = c.read(courseSearchProvider.notifier);
    expect(c.read(courseSearchProvider).hasMore, isTrue);
    unawaited(n.loadMore());
    unawaited(n.loadMore());
    await settle(40);
    expect(c.read(courseSearchProvider).items.length, 40);
    await n.loadMore();
    final s = c.read(courseSearchProvider);
    expect(s.items.length, 45);
    expect(s.hasMore, isFalse);
    await n.loadMore();
    expect(courseCalls(a).map((q) => Uri.splitQueryString(q)['page']), [
      '1',
      '2',
      '3',
    ]);
  });

  test(
    'BE-15: first page error shows the error; later page error keeps the list',
    () async {
      var fail = true;
      final a = FakeAdapter((o) async {
        final p = o.queryParameters['page'] as int;
        if (fail) return (500, {'code': 'INTERNAL_ERROR', 'message': ''});
        return (
          200,
          page(
            [for (var i = 0; i < 20; i++) courseSummary(p * 100 + i)],
            total: 30,
            p: p,
          ),
        );
      });
      final c = await container(a);
      await loaded(c);
      expect(c.read(courseSearchProvider).error?.code, 'INTERNAL_ERROR');

      fail = false;
      await c.read(courseSearchProvider.notifier).refresh();
      expect(c.read(courseSearchProvider).error, isNull);
      expect(c.read(courseSearchProvider).items.length, 20);

      fail = true;
      await c.read(courseSearchProvider.notifier).loadMore();
      final s = c.read(courseSearchProvider);
      expect(s.items.length, 20);
      expect(s.loadMoreError, isNotNull);
      expect(s.error, isNull);

      fail = false;
      await c.read(courseSearchProvider.notifier).loadMore();
      expect(c.read(courseSearchProvider).items.length, 40);
      expect(c.read(courseSearchProvider).loadMoreError, isNull);
    },
  );

  test('clearing the search and the area reloads right away', () async {
    final a = FakeAdapter((o) async => (200, page([courseSummary(1)])));
    final c = await container(a);
    await loaded(c);
    final n = c.read(courseSearchProvider.notifier);
    n.setQuery('long');
    await settle(350);
    n.setArea(areaGoVap['id'] as String);
    await settle();
    n.clearQuery();
    n.setArea(null);
    await settle();
    final s = c.read(courseSearchProvider);
    expect(s.query, '');
    expect(s.areaId, isNull);
    expect(s.filtered, isFalse);
    expect(courseCalls(a).last, 'page=1&pageSize=20');
  });
}
