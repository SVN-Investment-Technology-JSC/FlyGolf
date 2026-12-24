import 'dart:async';

import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../api/api_error.dart';
import '../api/generated/fly_golf_api.dart';
import '../app/providers.dart';
import '../auth/session.dart';

const tripsPageSize = 20;

/// The API has no `GET /me/trips` yet (SE1 ticket T18 item 1): the tab keeps its placeholder until
/// it answers.
bool tripsUnavailable(Object? error) =>
    error is ApiError && error.status == 404;

/// One tab of "My trips" (T18.S1): the loaded pages and paging state.
class TripsState {
  const TripsState({
    this.items = const [],
    this.total = 0,
    this.page = 0,
    this.loading = true,
    this.loadingMore = false,
    this.error,
    this.loadMoreError,
  });

  final List<Trip> items;
  final int total;
  final int page;
  final bool loading;
  final bool loadingMore;
  final Object? error;
  final Object? loadMoreError;

  bool get hasMore => items.length < total;

  TripsState copyWith({
    List<Trip>? items,
    int? total,
    int? page,
    bool? loading,
    bool? loadingMore,
    Object? error,
    Object? loadMoreError,
  }) => TripsState(
    items: items ?? this.items,
    total: total ?? this.total,
    page: page ?? this.page,
    loading: loading ?? this.loading,
    loadingMore: loadingMore ?? this.loadingMore,
    error: error,
    loadMoreError: loadMoreError,
  );
}

class TripsList extends Notifier<TripsState> {
  TripsList(this.tab);

  final ListMyTripsTabValue tab;
  int _generation = 0;

  @override
  TripsState build() {
    final me = ref.watch(sessionProvider.select((s) => s.me?.id));
    _generation++;
    if (me == null) return const TripsState(loading: false);
    Future.microtask(refresh);
    return const TripsState();
  }

  Future<ListMyTripsResponse200> _fetch(int page) => ref
      .read(apiClientProvider)
      .call(
        (api) => api.trips.listMyTrips(
          tab: ListMyTripsTab.fromJson(tab.value),
          page: page,
          pageSize: tripsPageSize,
        ),
      );

  /// First page again: opening the tab, pull to refresh, retry, back from a Flight.
  Future<void> refresh() async {
    final gen = ++_generation;
    state = state.copyWith(loading: true, items: state.items);
    try {
      final r = await _fetch(1);
      if (gen != _generation) return;
      state = TripsState(
        items: r.items,
        total: r.total,
        page: 1,
        loading: false,
      );
      ref.read(tripsBadgeProvider.notifier).set(r.needsActionCount);
    } catch (e) {
      if (gen != _generation) return;
      state = state.copyWith(loading: false, error: e);
    }
  }

  Future<void> loadMore() async {
    if (state.loading || state.loadingMore || !state.hasMore) return;
    final gen = _generation;
    state = state.copyWith(loadingMore: true);
    try {
      final r = await _fetch(state.page + 1);
      if (gen != _generation) return;
      final seen = {for (final t in state.items) t.flight.id.value};
      state = state.copyWith(
        items: [
          ...state.items,
          for (final t in r.items)
            if (!seen.contains(t.flight.id.value)) t,
        ],
        total: r.total,
        page: state.page + 1,
        loadingMore: false,
      );
      ref.read(tripsBadgeProvider.notifier).set(r.needsActionCount);
    } catch (e) {
      if (gen != _generation) return;
      state = state.copyWith(loadingMore: false, loadMoreError: e);
    }
  }
}

final tripsProvider =
    NotifierProvider.family<TripsList, TripsState, ListMyTripsTabValue>(
      TripsList.new,
    );

/// Trips waiting for this user (any tab), for the badge on the Trips tab. 0 when the API does not
/// answer yet.
class TripsBadge extends Notifier<int> {
  int _generation = 0;

  @override
  int build() {
    final me = ref.watch(sessionProvider.select((s) => s.me?.id));
    _generation++;
    if (me != null) Future.microtask(refresh);
    return 0;
  }

  void set(int count) => state = count;

  /// Reads the count with the smallest page: app start, back to the foreground.
  Future<void> refresh() async {
    final gen = ++_generation;
    try {
      final r = await ref
          .read(apiClientProvider)
          .call(
            (api) => api.trips.listMyTrips(
              tab: ListMyTripsTab.upcoming,
              page: 1,
              pageSize: 1,
            ),
          );
      if (gen == _generation) state = r.needsActionCount;
    } catch (_) {
      // The badge is a hint: keep the last count.
    }
  }
}

final tripsBadgeProvider = NotifierProvider<TripsBadge, int>(TripsBadge.new);

/// Trips that wait for this user first ("Needs you"), then the rest, each in API order.
({List<Trip> needsAction, List<Trip> others}) splitTrips(List<Trip> items) => (
  needsAction: [
    for (final t in items)
      if (t.needsAction != null) t,
  ],
  others: [
    for (final t in items)
      if (t.needsAction == null) t,
  ],
);
