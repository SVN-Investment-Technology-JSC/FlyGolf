import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../api/generated/fly_golf_api.dart';
import '../app/providers.dart';
import '../auth/session.dart';

/// Longest report reason the API accepts (`CreateReportInput.reason`).
const reportReasonMax = 500;

/// Blocked users can be many only in theory; the MVP lists them on one page.
const blockedPageSize = 100;

/// Duration? retry callback: no automatic retry, the screen shows a retry button.
Duration? _noRetry(int retryCount, Object error) => null;

/// "Người đã chặn" in Profile (T18.S7).
final blockedUsersProvider = FutureProvider.autoDispose<List<BlockedUser>>(
  retry: _noRetry,
  (ref) async {
    ref.watch(sessionProvider.select((s) => s.me?.id));
    final r = await ref
        .watch(apiClientProvider)
        .call(
          (api) => api.moderation.listBlockedUsers(pageSize: blockedPageSize),
        );
    return r.items;
  },
);

/// Report and block actions (T18.S8, FR-51, BR-14). Widgets hold a `WidgetRef`, so the actions
/// live on this object instead of free functions taking a `Ref`.
final moderationProvider = Provider<Moderation>(Moderation.new);

class Moderation {
  Moderation(this._ref);

  final Ref _ref;

  Future<void> report({
    required ReportTargetType targetType,
    required String targetId,
    required String reason,
  }) => _ref
      .read(apiClientProvider)
      .call(
        (api) => api.moderation.createReport(
          body: CreateReportInput(
            targetType: targetType,
            targetId: Uuid(targetId),
            reason: reason.trim(),
          ),
        ),
      );

  Future<void> block(String userId) async {
    await _ref
        .read(apiClientProvider)
        .call(
          (api) => api.moderation.blockUser(
            body: BlockUserRequest(userId: Uuid(userId)),
          ),
        );
    _ref.invalidate(blockedUsersProvider);
  }

  Future<void> unblock(String userId) async {
    await _ref
        .read(apiClientProvider)
        .call((api) => api.moderation.unblockUser(userId: Uuid(userId)));
    _ref.invalidate(blockedUsersProvider);
  }
}
