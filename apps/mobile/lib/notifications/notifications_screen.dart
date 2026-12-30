import 'dart:async';

import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import 'package:ionicons/ionicons.dart';
import 'package:material_ui/material_ui.dart';

import '../api/api_error.dart';
import '../api/generated/fly_golf_api.dart';
import '../app/router.dart';
import '../components/list_parts.dart';
import '../components/screen_state.dart';
import '../components/ui/ui.dart';
import '../i18n/strings.g.dart';
import '../theme/theme.dart';
import '../util/format.dart';
import 'notifications.dart';

/// Notifications tab (T18.S4): newest first, unread marked, tap opens the Flight.
class NotificationsScreen extends ConsumerWidget {
  const NotificationsScreen({super.key});

  static const _loadMoreExtent = 600.0;

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final t = context.t;
    final state = ref.watch(notificationsProvider);
    final notifier = ref.read(notificationsProvider.notifier);
    return Scaffold(
      backgroundColor: AppColors.surfaceMuted,
      body: SafeArea(
        bottom: false,
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            Padding(
              padding: const EdgeInsets.fromLTRB(
                AppSpacing.lg,
                AppSpacing.lg,
                AppSpacing.lg,
                AppSpacing.md,
              ),
              child: Wrap(
                alignment: WrapAlignment.spaceBetween,
                crossAxisAlignment: WrapCrossAlignment.center,
                spacing: AppSpacing.md,
                runSpacing: AppSpacing.sm,
                children: [
                  Semantics(
                    header: true,
                    child: Text(
                      t.notifications.title,
                      style: AppTypography.title.onSurface,
                    ),
                  ),
                  if (state.unreadCount > 0)
                    AppButton(
                      key: const ValueKey('read-all'),
                      title: t.notifications.readAll,
                      icon: Ionicons.checkmarkDoneOutline,
                      variant: ButtonVariant.secondary,
                      size: ButtonSize.sm,
                      onPressed: () async {
                        try {
                          await notifier.markAllRead();
                        } on ApiError catch (e) {
                          if (context.mounted) _snack(context, messageFor(e));
                        }
                      },
                    ),
                ],
              ),
            ),
            Expanded(child: _body(context, ref, state, notifier)),
          ],
        ),
      ),
    );
  }

  Widget _body(
    BuildContext context,
    WidgetRef ref,
    NotificationsState state,
    NotificationsFeed notifier,
  ) {
    final t = context.t;
    if (state.loading && state.items.isEmpty) return const ListSkeleton();
    if (state.error != null && state.items.isEmpty) {
      return RefreshIndicator(
        onRefresh: notifier.refresh,
        child: StateMessage(
          icon: Ionicons.cloudOfflineOutline,
          title: t.screenState.errorTitle,
          message: messageFor(state.error),
          actionTitle: t.common.retry,
          actionIcon: Ionicons.refresh,
          actionLoadingTitle: t.common.retrying,
          onAction: notifier.refresh,
        ),
      );
    }
    if (state.items.isEmpty) {
      return RefreshIndicator(
        onRefresh: notifier.refresh,
        child: StateMessage(
          icon: Ionicons.notificationsOutline,
          title: t.notifications.emptyTitle,
          message: t.notifications.empty,
        ),
      );
    }
    final footer = state.loadingMore
        ? const Padding(
            padding: EdgeInsets.all(AppSpacing.lg),
            child: Center(child: CircularProgressIndicator()),
          )
        : state.loadMoreError != null
        ? LoadMoreError(
            text: t.notifications.loadMoreError,
            onRetry: notifier.loadMore,
          )
        : null;
    return RefreshIndicator(
      onRefresh: notifier.refresh,
      child: NotificationListener<ScrollNotification>(
        onNotification: (n) {
          if (n.metrics.axis == Axis.vertical &&
              n.metrics.extentAfter < _loadMoreExtent) {
            notifier.loadMore();
          }
          return false;
        },
        child: ListView.separated(
          physics: const AlwaysScrollableScrollPhysics(),
          padding: const EdgeInsets.fromLTRB(
            AppSpacing.lg,
            0,
            AppSpacing.lg,
            AppSpacing.xl,
          ),
          itemCount: state.items.length + (footer == null ? 0 : 1),
          separatorBuilder: (_, _) => const SizedBox(height: AppSpacing.sm),
          itemBuilder: (context, i) {
            if (i == state.items.length) return footer!;
            final n = state.items[i];
            final flightId = notificationFlightId(n);
            return NotificationTile(
              key: ValueKey(n.id.value),
              item: n,
              read: state.isRead(n),
              onTap: () {
                unawaited(notifier.markRead(n));
                if (flightId != null) {
                  context.go(Routes.notificationFlight(flightId));
                }
              },
            );
          },
        ),
      ),
    );
  }
}

void _snack(BuildContext context, String text) {
  ScaffoldMessenger.maybeOf(context)
    ?..hideCurrentSnackBar()
    ..showSnackBar(SnackBar(content: Text(text)));
}

/// Icon per kind of notification; the text says what happened, the icon only helps scanning.
IconData notificationIcon(NotificationType type) => switch (type.toJson()) {
  'member_requested' => Ionicons.personAddOutline,
  'member_accepted' => Ionicons.checkmarkCircleOutline,
  'member_declined' || 'member_declined_expired' => Ionicons.closeCircleOutline,
  'member_withdrawn' => Ionicons.exitOutline,
  'flight_cancelled' => Ionicons.banOutline,
  'flight_schedule_changed' => Ionicons.timeOutline,
  'flight_reminder_24h' => Ionicons.alarmOutline,
  'recruitment_expired' => Ionicons.hourglassOutline,
  _ => Ionicons.flagOutline,
};

/// Headline of a notification, translated by its `type`; an unknown type gets a general line.
String notificationTitle(NotificationItem n, Translations t) {
  final text = t['notifications.type.${n.type.toJson()}'];
  return text is String ? text : t.notifications.typeUnknown;
}

/// Context lines under the headline: course and tee time, then the reason or proposed time.
List<String> notificationLines(NotificationItem n, Translations t) {
  final course = notificationText(n, 'courseName');
  final tee = notificationTime(n, 'teeTime');
  final proposed = notificationTime(n, 'proposedTeeTime');
  final reason = notificationText(n, 'reason');
  return [
    [?course, if (tee != null) formatTeeTime(tee, t)].join(' · '),
    if (proposed != null)
      t.notifications.proposed(time: formatTeeTime(proposed, t)),
    if (reason != null) t.notifications.reason(reason: reason),
  ].where((l) => l.isNotEmpty).toList();
}

class NotificationTile extends StatelessWidget {
  const NotificationTile({
    super.key,
    required this.item,
    required this.read,
    required this.onTap,
  });

  final NotificationItem item;
  final bool read;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) {
    final t = context.t;
    final title = notificationTitle(item, t);
    final lines = notificationLines(item, t);
    final time = formatDeadline(item.createdAt.value);
    return Semantics(
      button: true,
      label: [
        if (!read) t.notifications.unread,
        title,
        ...lines,
        time,
      ].join('. '),
      excludeSemantics: true,
      child: Material(
        color: read ? AppColors.surface : AppColors.primarySoft,
        borderRadius: BorderRadius.circular(AppRadius.card),
        child: InkWell(
          borderRadius: BorderRadius.circular(AppRadius.card),
          onTap: onTap,
          child: Padding(
            padding: const EdgeInsets.all(AppSpacing.md),
            child: Row(
              crossAxisAlignment: CrossAxisAlignment.start,
              spacing: AppSpacing.md,
              children: [
                Icon(
                  notificationIcon(item.type),
                  size: 24,
                  color: read ? AppColors.textMuted : AppColors.primary,
                ),
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    spacing: 2,
                    children: [
                      Text(
                        title,
                        style:
                            (read
                                    ? AppTypography.body
                                    : AppTypography.bodyStrong)
                                .onSurface,
                      ),
                      for (final l in lines)
                        Text(l, style: AppTypography.body.muted),
                      Text(time, style: AppTypography.caption.muted),
                    ],
                  ),
                ),
                // Unread is also said in words for the screen reader, and shown by the bold title.
                if (!read)
                  Padding(
                    padding: const EdgeInsets.only(top: AppSpacing.xs),
                    child: Container(
                      width: 10,
                      height: 10,
                      decoration: const BoxDecoration(
                        color: AppColors.primary,
                        shape: BoxShape.circle,
                      ),
                    ),
                  ),
              ],
            ),
          ),
        ),
      ),
    );
  }
}
