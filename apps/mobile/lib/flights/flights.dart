import 'dart:async';
import 'dart:math';

import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../api/api_error.dart';
import '../api/generated/fly_golf_api.dart';
import '../app/providers.dart';
import '../auth/session.dart';

/// Page size of the Flight list (wireframe S3: load more on scroll).
const flightPageSize = 20;

/// Flights shown in the "Flights recruiting at this course" block on the course screen.
const courseFlightsLimit = 3;

/// No automatic retry: screens show the error with a retry button, and retrying a 404 never helps.
Duration? _noRetry(int retryCount, Object error) => null;

/// Time rules for creating a Flight (minimum lead time, default recruit deadline).
final flightRulesProvider = FutureProvider.autoDispose<FlightRules>(
  retry: _noRetry,
  (ref) =>
      ref.watch(apiClientProvider).call((api) => api.flights.getFlightRules()),
);

/// Purposes offered when creating a Flight (configuration data from the API).
final flightPurposesProvider =
    FutureProvider.autoDispose<List<FlightPurposeItem>>(retry: _noRetry, (
      ref,
    ) async {
      final r = await ref
          .watch(apiClientProvider)
          .call((api) => api.flights.listFlightPurposes());
      return [...r.items]..sort((a, b) => a.sortOrder.compareTo(b.sortOrder));
    });

/// The course a filter or form refers to: id plus the name to show on chips.
class CourseRef {
  const CourseRef(this.id, this.name);

  final String id;
  final String name;

  @override
  bool operator ==(Object other) => other is CourseRef && other.id == id;

  @override
  int get hashCode => id.hashCode;
}

/// Filter of the Flight list. [date] is a Vietnam calendar day (`YYYY-MM-DD`), as the API expects.
class FlightFilter {
  const FlightFilter({this.date, this.course, this.openOnly = true});

  final String? date;
  final CourseRef? course;

  /// "Còn chỗ": only Flights with open slots (API default).
  final bool openOnly;

  bool get isDefault => date == null && course == null && openOnly;

  FlightFilter copyWith({
    String? Function()? date,
    CourseRef? Function()? course,
    bool? openOnly,
  }) => FlightFilter(
    date: date != null ? date() : this.date,
    course: course != null ? course() : this.course,
    openOnly: openOnly ?? this.openOnly,
  );

  @override
  bool operator ==(Object other) =>
      other is FlightFilter &&
      other.date == date &&
      other.course == course &&
      other.openOnly == openOnly;

  @override
  int get hashCode => Object.hash(date, course, openOnly);
}

class FlightSearchState {
  const FlightSearchState({
    this.filter = const FlightFilter(),
    this.items = const [],
    this.total = 0,
    this.page = 0,
    this.loading = true,
    this.loadingMore = false,
    this.error,
    this.loadMoreError,
  });

  final FlightFilter filter;
  final List<FlightSummary> items;
  final int total;

  /// Last page loaded, 0 before the first page arrives.
  final int page;
  final bool loading;
  final bool loadingMore;

  /// First page failed: the list shows the error screen.
  final ApiError? error;

  /// A later page failed: the list stays and shows a retry row at the end.
  final ApiError? loadMoreError;

  bool get hasMore => page > 0 && items.length < total;

  FlightSearchState copyWith({
    FlightFilter? filter,
    List<FlightSummary>? items,
    int? total,
    int? page,
    bool? loading,
    bool? loadingMore,
    ApiError? Function()? error,
    ApiError? Function()? loadMoreError,
  }) => FlightSearchState(
    filter: filter ?? this.filter,
    items: items ?? this.items,
    total: total ?? this.total,
    page: page ?? this.page,
    loading: loading ?? this.loading,
    loadingMore: loadingMore ?? this.loadingMore,
    error: error != null ? error() : this.error,
    loadMoreError: loadMoreError != null ? loadMoreError() : this.loadMoreError,
  );
}

/// The Flight tab list (S3). Kept for the whole session so "See all" on a course can set the
/// filter before switching tabs; rebuilt when the signed-in user changes.
class FlightSearch extends Notifier<FlightSearchState> {
  int _generation = 0;

  @override
  FlightSearchState build() {
    ref.watch(sessionProvider.select((s) => s.me?.id));
    // Skip when a filter was set before the first load (e.g. "See all" on a course screen).
    Future.microtask(() {
      if (_generation == 0) _loadFirst(state);
    });
    return const FlightSearchState();
  }

  void setFilter(FlightFilter filter) {
    if (filter == state.filter && state.error == null) return;
    _loadFirst(state.copyWith(filter: filter));
  }

  /// Pull to refresh, the retry button, and after any change to a Flight.
  Future<void> refresh() => _loadFirst(state);

  Future<void> loadMore() async {
    final s = state;
    if (s.loading || s.loadingMore || !s.hasMore) return;
    final gen = _generation;
    state = s.copyWith(loadingMore: true, loadMoreError: () => null);
    try {
      final r = await _fetch(s.filter, s.page + 1);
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

  Future<void> _loadFirst(FlightSearchState next) async {
    final gen = ++_generation;
    state = next.copyWith(
      loading: true,
      loadingMore: false,
      error: () => null,
      loadMoreError: () => null,
      // Keep the list while refreshing with the same filter so it does not flash empty.
      items: next.filter == state.filter ? state.items : const [],
    );
    try {
      final r = await _fetch(next.filter, 1);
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

  Future<ListFlightsResponse200> _fetch(FlightFilter f, int page) => ref
      .read(apiClientProvider)
      .call(
        (api) => api.flights.listFlights(
          date: f.date,
          courseId: f.course == null ? null : Uuid(f.course!.id),
          hasOpenSlots: f.openOnly,
          page: page,
          pageSize: flightPageSize,
        ),
      );
}

final flightSearchProvider = NotifierProvider<FlightSearch, FlightSearchState>(
  FlightSearch.new,
);

/// Flights recruiting at one course, for the block on the course screen (open slots only).
final courseFlightsProvider = FutureProvider.autoDispose
    .family<ListFlightsResponse200, String>(
      retry: _noRetry,
      (ref, courseId) => ref
          .watch(apiClientProvider)
          .call(
            (api) => api.flights.listFlights(
              courseId: Uuid(courseId),
              pageSize: courseFlightsLimit,
            ),
          ),
    );

/// Error codes after which the shown Flight is out of date and is read again.
const _staleCodes = {
  'FLIGHT_FULL',
  'RECRUITMENT_CLOSED',
  'INVALID_STATE',
  'STALE_VERSION',
  'ALREADY_REQUESTED',
};

/// One Flight (S4) and the actions on it. Every action replaces the Flight with the API's answer,
/// so the screen updates without another request, and refreshes the lists that may show it.
class FlightDetailNotifier extends AsyncNotifier<FlightDetail> {
  FlightDetailNotifier(this.id);

  final String id;

  @override
  Future<FlightDetail> build() => _get();

  Future<FlightDetail> _get() => ref
      .read(apiClientProvider)
      .call((api) => api.flights.getFlight(flightId: Uuid(id)));

  /// Pull to refresh; keeps the shown Flight while loading. If a Flight is already shown and the
  /// reload fails (other than 404), the Flight stays and the error is rethrown for a snackbar.
  Future<void> reload() async {
    try {
      state = AsyncData(await _get());
    } on ApiError catch (e, st) {
      if (e.code == 'NOT_FOUND' || !state.hasValue) {
        state = AsyncError(e, st);
      } else {
        rethrow;
      }
    }
  }

  Future<void> requestJoin(String? message) => _run(
    (api) => api.flights.requestJoin(
      flightId: Uuid(id),
      body: RequestJoinRequest(
        message: (message ?? '').trim().isEmpty ? null : message!.trim(),
      ),
    ),
  );

  Future<void> cancelJoinRequest() =>
      _run((api) => api.flights.cancelJoinRequest(flightId: Uuid(id)));

  /// Leaves the Flight; [reason] is optional and shown to the Host.
  Future<void> withdraw([String? reason]) {
    final text = (reason ?? '').trim();
    return _run(
      (api) => api.flights.withdrawFromFlight(
        flightId: Uuid(id),
        body: WithdrawFromFlightRequest(reason: text.isEmpty ? null : text),
      ),
    );
  }

  /// Host records who played (FR-25, BR-12): `true` = attended, `false` = no-show, for every
  /// accepted member including the Host. Calling it again edits the record (within 7 days).
  Future<void> recordAttendance(Map<String, bool> attended) => _run(
    (api) => api.flights.recordAttendance(
      flightId: Uuid(id),
      body: RecordAttendanceRequest(
        items: [
          for (final e in attended.entries)
            RecordAttendanceRequestItemsItem(
              memberId: Uuid(e.key),
              status: e.value
                  ? RecordAttendanceRequestItemsItemStatus.attended
                  : RecordAttendanceRequestItemsItemStatus.noShow,
            ),
        ],
      ),
    ),
  );

  Future<void> accept(String memberId) => _run(
    (api) =>
        api.flights.acceptMember(flightId: Uuid(id), memberId: Uuid(memberId)),
  );

  Future<void> decline(String memberId) => _run(
    (api) =>
        api.flights.declineMember(flightId: Uuid(id), memberId: Uuid(memberId)),
  );

  Future<void> closeRecruitment() =>
      _run((api) => api.flights.closeRecruitment(flightId: Uuid(id)));

  Future<void> reopenRecruitment() =>
      _run((api) => api.flights.reopenRecruitment(flightId: Uuid(id)));

  Future<void> cancel(String reason) => _run(
    (api) => api.flights.cancelFlight(
      flightId: Uuid(id),
      body: CancelFlightRequest(reason: reason.trim()),
    ),
  );

  /// Host edits the Flight (T18.S3). A new course, day or a tee time moved past the threshold is
  /// a schedule change: the API tells members and cancels the open course request (BR-08).
  Future<void> edit(UpdateFlightInput input) =>
      _run((api) => api.flights.updateFlight(flightId: Uuid(id), body: input));

  /// Host sends the course request (T17). The API takes the wanted time and player count from the
  /// Flight; [hostPhoneConsent] is always true because the form blocks sending without it.
  Future<void> sendCourseRequest(String? note) {
    final text = (note ?? '').trim();
    return _run(
      (api) => api.courseRequests.sendCourseRequest(
        flightId: Uuid(id),
        body: SendCourseRequestRequest(
          hostPhoneConsent: SendCourseRequestRequestHostPhoneConsent.true2,
          note: text.isEmpty ? null : text,
        ),
      ),
    );
  }

  /// Host takes the time the course proposed: the Flight moves to it and members are told (BR-08).
  Future<void> acceptCourseProposal() => _run(
    (api) => api.courseRequests.acceptCourseProposal(flightId: Uuid(id)),
  );

  /// Host turns down the proposed time: the request is cancelled and may be sent again.
  Future<void> declineCourseProposal() => _run(
    (api) => api.courseRequests.declineCourseProposal(flightId: Uuid(id)),
  );

  /// Runs an action. On success shows the new Flight; on an error that means the Flight changed
  /// meanwhile (full, closed, edited elsewhere) reads it again. Always rethrows [ApiError] so the
  /// screen can show the message.
  Future<void> _run(
    Future<FlightDetail> Function(FlyGolfApi api) action,
  ) async {
    try {
      final detail = await ref.read(apiClientProvider).call(action);
      state = AsyncData(detail);
      refreshFlightLists(ref, courseId: detail.course.id.value);
    } on ApiError catch (e) {
      if (_staleCodes.contains(e.code)) {
        unawaited(reload().then((_) {}, onError: (_) {}));
        refreshFlightLists(ref);
      } else if (e.code == 'NOT_FOUND') {
        state = AsyncError(e, StackTrace.current);
        refreshFlightLists(ref);
      }
      rethrow;
    }
  }
}

final flightDetailProvider = AsyncNotifierProvider.autoDispose
    .family<FlightDetailNotifier, FlightDetail, String>(
      FlightDetailNotifier.new,
      retry: _noRetry,
    );

/// After a Flight changes: reload the Flight tab list and the course blocks that may show it.
void refreshFlightLists(Ref ref, {String? courseId}) {
  if (ref.read(flightSearchProvider.exists)) {
    unawaited(ref.read(flightSearchProvider.notifier).refresh());
  }
  if (courseId != null) {
    ref.invalidate(courseFlightsProvider(courseId));
  } else {
    ref.invalidate(courseFlightsProvider);
  }
}

/// Creates a Flight. [idempotencyKey] stays the same for every retry of one form, so a retry
/// after a lost answer does not create a second Flight.
Future<FlightDetail> createFlight(
  Ref ref,
  CreateFlightInput input, {
  required String idempotencyKey,
}) async {
  final detail = await ref
      .read(apiClientProvider)
      .call(
        (api) => api.flights.createFlight(
          body: input,
          idempotencyKey: idempotencyKey,
        ),
      );
  refreshFlightLists(ref, courseId: detail.course.id.value);
  return detail;
}

/// Lets widgets call [createFlight] (they hold a `WidgetRef`, not a `Ref`).
final flightCreatorProvider = Provider<FlightCreator>(FlightCreator.new);

class FlightCreator {
  FlightCreator(this._ref);

  final Ref _ref;

  Future<FlightDetail> create(CreateFlightInput input, String key) =>
      createFlight(_ref, input, idempotencyKey: key);
}

/// Random UUID v4 for `Idempotency-Key`.
String newIdempotencyKey([Random? random]) {
  final r = random ?? Random.secure();
  final b = List<int>.generate(16, (_) => r.nextInt(256));
  b[6] = (b[6] & 0x0f) | 0x40;
  b[8] = (b[8] & 0x3f) | 0x80;
  String h(int i) => b[i].toRadixString(16).padLeft(2, '0');
  final s = List.generate(16, h).join();
  return '${s.substring(0, 8)}-${s.substring(8, 12)}-${s.substring(12, 16)}-'
      '${s.substring(16, 20)}-${s.substring(20)}';
}
