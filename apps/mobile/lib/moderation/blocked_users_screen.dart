import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:ionicons/ionicons.dart';
import 'package:material_ui/material_ui.dart';

import '../api/api_error.dart';
import '../api/generated/fly_golf_api.dart';
import '../components/form_scaffold.dart';
import '../components/list_parts.dart';
import '../components/screen_state.dart';
import '../components/sheet.dart';
import '../components/ui/ui.dart';
import '../i18n/strings.g.dart';
import '../theme/theme.dart';
import '../util/format.dart';
import 'moderation.dart';

/// "Người đã chặn" (T18.S7): people I blocked, each with "Bỏ chặn" after a confirmation.
class BlockedUsersScreen extends ConsumerWidget {
  const BlockedUsersScreen({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final t = context.t;
    final list = ref.watch(blockedUsersProvider);
    Future<void> reload() =>
        ref.refresh(blockedUsersProvider.future).then((_) {}, onError: (_) {});
    return Scaffold(
      backgroundColor: AppColors.surfaceMuted,
      appBar: plainAppBar(title: Text(t.moderation.blockedTitle)),
      body: switch (list) {
        AsyncData(:final value) when value.isEmpty => RefreshIndicator(
          onRefresh: reload,
          child: StateMessage(
            icon: Ionicons.happyOutline,
            title: t.moderation.blockedEmptyTitle,
            message: t.moderation.blockedEmpty,
          ),
        ),
        AsyncData(:final value) => RefreshIndicator(
          onRefresh: reload,
          child: ListView.separated(
            physics: const AlwaysScrollableScrollPhysics(),
            padding: const EdgeInsets.all(AppSpacing.lg),
            itemCount: value.length + 1,
            separatorBuilder: (_, _) => const SizedBox(height: AppSpacing.sm),
            itemBuilder: (context, i) => i == 0
                ? Text(
                    t.moderation.blockedLead,
                    style: AppTypography.body.muted,
                  )
                : _BlockedTile(user: value[i - 1]),
          ),
        ),
        AsyncError(:final error) => StateMessage(
          icon: Ionicons.cloudOfflineOutline,
          title: t.screenState.errorTitle,
          message: messageFor(error),
          actionTitle: t.common.retry,
          actionIcon: Ionicons.refresh,
          actionLoadingTitle: t.common.retrying,
          onAction: reload,
        ),
        _ => const ListSkeleton(),
      },
    );
  }
}

class _BlockedTile extends ConsumerWidget {
  const _BlockedTile({required this.user});

  final BlockedUser user;

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final t = context.t.moderation;
    return AppCard(
      child: Row(
        spacing: AppSpacing.md,
        children: [
          Expanded(
            child: MergeSemantics(
              child: Row(
                spacing: AppSpacing.md,
                children: [
                  ExcludeSemantics(
                    child: Avatar(
                      name: user.displayName,
                      imageUrl: user.avatarUrl,
                    ),
                  ),
                  Expanded(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      spacing: 2,
                      children: [
                        Text(
                          user.displayName,
                          style: AppTypography.bodyStrong.onSurface,
                        ),
                        Text(
                          t.blockedAt(
                            time: formatDeadline(user.createdAt.value),
                          ),
                          style: AppTypography.caption.muted,
                        ),
                      ],
                    ),
                  ),
                ],
              ),
            ),
          ),
          AppButton(
            key: ValueKey('unblock-${user.userId.value}'),
            title: t.unblock,
            variant: ButtonVariant.secondary,
            size: ButtonSize.sm,
            // Opening the sheet must not keep the button busy while it is open.
            onPressed: () {
              showAppSheet<void>(
                context,
                title: t.unblockTitle(name: user.displayName),
                builder: (ctx) => Column(
                  mainAxisSize: MainAxisSize.min,
                  crossAxisAlignment: CrossAxisAlignment.stretch,
                  spacing: AppSpacing.md,
                  children: [
                    Text(t.unblockBody, style: AppTypography.body.onSurface),
                    AppButton(
                      key: const ValueKey('confirm-unblock'),
                      title: t.unblock,
                      fullWidth: true,
                      loadingTitle: ctx.t.common.processing,
                      onPressed: () async {
                        try {
                          await ref
                              .read(moderationProvider)
                              .unblock(user.userId.value);
                          if (ctx.mounted) Navigator.of(ctx).pop();
                        } on ApiError catch (e) {
                          if (ctx.mounted) {
                            ScaffoldMessenger.maybeOf(ctx)
                              ?..hideCurrentSnackBar()
                              ..showSnackBar(
                                SnackBar(content: Text(messageFor(e))),
                              );
                          }
                        }
                      },
                    ),
                    AppButton(
                      title: ctx.t.flight.action.keep,
                      variant: ButtonVariant.ghost,
                      fullWidth: true,
                      onPressed: () => Navigator.of(ctx).pop(),
                    ),
                  ],
                ),
              );
            },
          ),
        ],
      ),
    );
  }
}
