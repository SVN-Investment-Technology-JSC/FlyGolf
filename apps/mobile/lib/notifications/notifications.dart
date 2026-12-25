import 'dart:async';

import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../api/api_error.dart';
import '../api/generated/fly_golf_api.dart';
import '../app/providers.dart';
import '../auth/session.dart';

/// Page size of the notification inbox.
const notificationPageSize = 20;

class NotificationsState {
  const NotificationsState({
    this.items = const [],
    this.total = 0,
    this.page = 0,
    this.unreadCount = 0,
    this.readIds = const {},
    this.loading = true,
    this.loadingMore = false,
    this.markingAll = false,
    this.error,
    this.loadMoreError,
  });

  final List<NotificationItem> items;
  final int total;

  /// Last page loaded, 0 before the first page arrives.
  final int page;

  /// Unread notifications on the server, for the tab badge.
  final int unreadCount;

  /// Items read on this device since they were loaded; the server copy may still say unread.
  final Set<String> readIds;
  final bool loading;
  final bool loadingMore;
  final bool markingAll;
  final ApiError? error;
  final ApiError? loadMoreError;

  bool get hasMore => page > 0 && items.length < total;

  bool isRead(NotificationItem n) =>
      n.readAt != null || readIds.contains(n.id.value);

  NotificationsState copyWith({
    List<NotificationItem>? items,
    int? total,
    int? page,
    int? unreadCount,
    Set<String>? readIds,
    bool? loading,
    bool? loadingMore,
    bool? markingAll,
    ApiError? Function()? error,
    ApiError? Function()? loadMoreError,
  }) => NotificationsState(
    items: items ?? this.items,
    total: total ?? this.total,
    page: page ?? this.page,
    unreadCount: unreadCount ?? this.unreadCount,
    readIds: readIds ?? this.readIds,
    loading: loading ?? this.loading,
    loadingMore: loadingMore ?? this.loadingMore,
    markingAll: markingAll ?? this.markingAll,
    error: error != null ? error() : this.error,
    loadMoreError: loadMoreError != null ? loadMoreError() : this.loadMoreError,
  );
}

/// The notification inbox (T18.S4) and the unread count of the tab badge. Kept for the whole
/// session; rebuilt when the signed-in user changes.
class NotificationsFeed extends Notifier<NotificationsState> {
  int _generation = 0;

  @override
  NotificationsState build() {
    final me = ref.watch(sessionProvider.select((s) => s.me?.id));
    _generation++;
    if (me == null) return const NotificationsState(loading: false);
    Future.microtask(refresh);
    return const NotificationsState();
  }

  /// First page again: pull to refresh, retry, opening the tab, app back to the foreground,
  /// a push while the app is open.
  Future<void> refresh() async {
    final gen = ++_generation;
    state = state.copyWith(
      loading: true,
      error: () => null,
      loadMoreError: () => null,
    );
    try {
      final r = await _fetch(1);
      if (gen != _generation) return;
      state = state.copyWith(
        items: r.items,
        total: r.total,
        page: 1,
        unreadCount: r.unreadCount,
        readIds: const {},
        loading: false,
        loadingMore: false,
      );
    } on ApiError catch (e) {
      if (gen != _generation) return;
      state = state.copyWith(loading: false, error: () => e);
    }
  }

  Future<void> loadMore() async {
    final s = state;
    if (s.loading || s.loadingMore || !s.hasMore) return;
    final gen = _generation;
    state = s.copyWith(loadingMore: true, loadMoreError: () => null);
    try {
      final r = await _fetch(s.page + 1);
      if (gen != _generation) return;
      final known = {for (final n in state.items) n.id.value};
      state = state.copyWith(
        items: [
          ...state.items,
          ...r.items.where((n) => !known.contains(n.id.value)),
        ],
        total: r.total,
        page: s.page + 1,
        unreadCount: r.unreadCount,
        loadingMore: false,
      );
    } on ApiError catch (e) {
      if (gen != _generation) return;
      state = state.copyWith(loadingMore: false, loadMoreError: () => e);
    }
  }

  /// Marks one notification read. Shown as read at once; a failure is ignored because the next
  /// refresh shows the server's state again.
  Future<void> markRead(NotificationItem n) async {
    if (state.isRead(n)) return;
    state = state.copyWith(
      readIds: {...state.readIds, n.id.value},
      unreadCount: state.unreadCount > 0 ? state.unreadCount - 1 : 0,
    );
    try {
      await ref
          .read(apiClientProvider)
          .call(
            (api) =>
                api.notifications.markNotificationRead(notificationId: n.id),
          );
    } on ApiError catch (_) {}
  }

  /// "Đọc tất cả". Ignored while a previous call is still running (double tap).
  Future<void> markAllRead() async {
    if (state.markingAll) return;
    state = state.copyWith(markingAll: true);
    try {
      await ref
          .read(apiClientProvider)
          .call((api) => api.notifications.markAllNotificationsRead());
      state = state.copyWith(
        markingAll: false,
        unreadCount: 0,
        readIds: {...state.readIds, for (final n in state.items) n.id.value},
      );
    } on ApiError catch (_) {
      state = state.copyWith(markingAll: false);
      rethrow;
    }
  }

  Future<ListNotificationsResponse200> _fetch(int page) => ref
      .read(apiClientProvider)
      .call(
        (api) => api.notifications.listNotifications(
          page: page,
          pageSize: notificationPageSize,
        ),
      );
}

final notificationsProvider =
    NotifierProvider<NotificationsFeed, NotificationsState>(
      NotificationsFeed.new,
    );

/// Unread count for the Notifications tab badge.
final unreadNotificationsProvider = Provider<int>(
  (ref) => ref.watch(notificationsProvider.select((s) => s.unreadCount)),
);

/// The Flight a notification is about, when its payload names one.
String? notificationFlightId(NotificationItem n) {
  final id = n.payload['flightId'];
  return id is String && id.isNotEmpty ? id : null;
}

/// A date-time field of the payload (`teeTime`, `proposedTeeTime`), or null.
DateTime? notificationTime(NotificationItem n, String key) {
  final v = n.payload[key];
  return v is String ? DateTime.tryParse(v) : null;
}

/// A text field of the payload (`courseName`, `reason`), or null when missing or blank.
String? notificationText(NotificationItem n, String key) {
  final v = n.payload[key];
  return v is String && v.trim().isNotEmpty ? v.trim() : null;
}
