import 'dart:async';

import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../api/api_error.dart';
import '../api/generated/auth/models/uuid.dart';
import '../api/generated/courses/models/area.dart';
import '../api/generated/courses/models/course_detail.dart';
import '../api/generated/courses/models/course_summary.dart';
import '../app/providers.dart';

/// Page size of the course list (wireframe S1: load more on scroll, 20 per page).
const coursePageSize = 20;

/// How long to wait after the last keystroke before searching.
const searchDebounce = Duration(milliseconds: 300);

/// No automatic retry: the screens show the error with a retry button right away,
/// and retrying a 404 (course hidden) never helps.
Duration? _noRetry(int retryCount, Object error) => null;

/// Areas that have published courses (filter chips on Explore).
final areasProvider = FutureProvider.autoDispose<List<Area>>(retry: _noRetry, (
  ref,
) async {
  final r = await ref
      .watch(apiClientProvider)
      .call((api) => api.courses.listAreas());
  return r.items;
});

/// One course (S2). 404 means the course was hidden or never existed.
final courseDetailProvider = FutureProvider.autoDispose
    .family<CourseDetail, String>(retry: _noRetry, (ref, id) {
      return ref
          .watch(apiClientProvider)
          .call((api) => api.courses.getCourse(courseId: Uuid(id)));
    });

class CourseSearchState {
  const CourseSearchState({
    this.query = '',
    this.areaId,
    this.items = const [],
    this.total = 0,
    this.page = 0,
    this.loading = true,
    this.loadingMore = false,
    this.error,
    this.loadMoreError,
  });

  /// Text the search ran with (trimmed), not what is currently typed.
  final String query;
  final String? areaId;
  final List<CourseSummary> items;
  final int total;

  /// Last page loaded, 0 before the first page arrives.
  final int page;

  /// Loading the first page (first open, new search, new area, refresh after an error).
  final bool loading;
  final bool loadingMore;

  /// First page failed: the list shows the error screen.
  final ApiError? error;

  /// A later page failed: the list stays and shows a retry row at the end.
  final ApiError? loadMoreError;

  bool get hasMore => page > 0 && items.length < total;
  bool get filtered => query.isNotEmpty || areaId != null;

  CourseSearchState copyWith({
    String? query,
    String? Function()? areaId,
    List<CourseSummary>? items,
    int? total,
    int? page,
    bool? loading,
    bool? loadingMore,
    ApiError? Function()? error,
    ApiError? Function()? loadMoreError,
  }) => CourseSearchState(
    query: query ?? this.query,
    areaId: areaId != null ? areaId() : this.areaId,
    items: items ?? this.items,
    total: total ?? this.total,
    page: page ?? this.page,
    loading: loading ?? this.loading,
    loadingMore: loadingMore ?? this.loadingMore,
    error: error != null ? error() : this.error,
    loadMoreError: loadMoreError != null ? loadMoreError() : this.loadMoreError,
  );
}

/// Course search on Explore: name (accent-insensitive on the server), area, paging.
/// A newer search drops the results of older requests that answer late.
class CourseSearch extends Notifier<CourseSearchState> {
  Timer? _debounce;
  int _generation = 0;

  @override
  CourseSearchState build() {
    ref.onDispose(() => _debounce?.cancel());
    Future.microtask(() => _loadFirst(const CourseSearchState()));
    return const CourseSearchState();
  }

  /// Called on every keystroke; searches after [searchDebounce].
  void setQuery(String text) {
    _debounce?.cancel();
    final q = text.trim();
    if (q == state.query) return;
    _debounce = Timer(
      searchDebounce,
      () => _loadFirst(state.copyWith(query: q)),
    );
  }

  /// Clears the search right away (clear button, "show all areas").
  void clearQuery() {
    _debounce?.cancel();
    if (state.query.isEmpty) return;
    _loadFirst(state.copyWith(query: ''));
  }

  void setArea(String? areaId) {
    if (areaId == state.areaId) return;
    _loadFirst(state.copyWith(areaId: () => areaId));
  }

  /// Pull to refresh and the retry button: reloads page 1 with the same filters.
  Future<void> refresh() => _loadFirst(state);

  Future<void> loadMore() async {
    final s = state;
    if (s.loading || s.loadingMore || !s.hasMore) return;
    final gen = _generation;
    state = s.copyWith(loadingMore: true, loadMoreError: () => null);
    try {
      final r = await _fetch(s.query, s.areaId, s.page + 1);
      if (gen != _generation) return;
      state = state.copyWith(
        items: [...state.items, ...r.items],
        total: r.total,
        page: s.page + 1,
        loadingMore: false,
      );
    } on ApiError catch (e) {
      if (gen != _generation) return;
      state = state.copyWith(loadingMore: false, loadMoreError: () => e);
    }
  }

  Future<void> _loadFirst(CourseSearchState next) async {
    final gen = ++_generation;
    state = next.copyWith(
      loading: true,
      loadingMore: false,
      error: () => null,
      loadMoreError: () => null,
      // Keep the old list while refreshing so pull to refresh does not flash empty.
      items: next.query == state.query && next.areaId == state.areaId
          ? state.items
          : const [],
    );
    try {
      final r = await _fetch(next.query, next.areaId, 1);
      if (gen != _generation) return;
      state = state.copyWith(
        items: r.items,
        total: r.total,
        page: 1,
        loading: false,
      );
    } on ApiError catch (e) {
      if (gen != _generation) return;
      state = state.copyWith(loading: false, error: () => e);
    }
  }

  Future<({List<CourseSummary> items, int total})> _fetch(
    String query,
    String? areaId,
    int page,
  ) async {
    final r = await ref
        .read(apiClientProvider)
        .call(
          (api) => api.courses.listCourses(
            q: query.isEmpty ? null : query,
            areaId: areaId == null ? null : Uuid(areaId),
            page: page,
            pageSize: coursePageSize,
          ),
        );
    return (items: r.items, total: r.total);
  }
}

final courseSearchProvider =
    NotifierProvider.autoDispose<CourseSearch, CourseSearchState>(
      CourseSearch.new,
    );
