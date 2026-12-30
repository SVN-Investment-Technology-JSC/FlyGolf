import 'dart:async';

import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:ionicons/ionicons.dart';
import 'package:material_ui/material_ui.dart';

import '../api/api_error.dart';
import '../api/generated/fly_golf_api.dart';
import '../components/sheet.dart';
import '../components/ui/ui.dart';
import '../i18n/strings.g.dart';
import '../theme/theme.dart';
import 'moderation.dart';

void _snack(BuildContext context, String text) {
  ScaffoldMessenger.maybeOf(context)
    ?..hideCurrentSnackBar()
    ..showSnackBar(SnackBar(content: Text(text)));
}

/// Quick reasons offered in the report sheet; the text sent is the reason in the user's language,
/// optionally followed by their own words.
const reportReasonKeys = ['spam', 'abuse', 'noShow', 'fake', 'other'];

/// Builds the reason sent to the API from a quick reason and free text. Returns null when both
/// are empty (the sheet asks for one of them).
String? composeReportReason(String? quick, String text) {
  final detail = text.trim();
  final parts = [?quick, if (detail.isNotEmpty) detail];
  if (parts.isEmpty) return null;
  final joined = parts.join(': ');
  return joined.length > reportReasonMax
      ? joined.substring(0, reportReasonMax)
      : joined;
}

/// "⋯" menu for another member of a Flight: report or block that person (T18.S8).
/// [onBlocked] runs after a block succeeds (the caller reloads or leaves the Flight).
Future<void> showMemberActions(
  BuildContext context, {
  required String userId,
  required String name,
  required FutureOr<void> Function() onBlocked,
}) {
  final t = context.t.moderation;
  return showAppSheet<void>(
    context,
    title: name,
    builder: (ctx) => Column(
      mainAxisSize: MainAxisSize.min,
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        SheetOption(
          key: const ValueKey('report-user'),
          icon: Ionicons.flagOutline,
          label: t.reportUser,
          onTap: () {
            Navigator.of(ctx).pop();
            unawaited(
              showReportSheet(
                context,
                targetType: ReportTargetType.user,
                targetId: userId,
                title: t.reportUserTitle(name: name),
              ),
            );
          },
        ),
        SheetOption(
          key: const ValueKey('block-user'),
          icon: Ionicons.banOutline,
          label: t.blockUser,
          onTap: () {
            Navigator.of(ctx).pop();
            unawaited(
              showBlockSheet(
                context,
                userId: userId,
                name: name,
                onBlocked: onBlocked,
              ),
            );
          },
        ),
      ],
    ),
  );
}

Future<void> showReportSheet(
  BuildContext context, {
  required ReportTargetType targetType,
  required String targetId,
  required String title,
}) => showAppSheet<void>(
  context,
  title: title,
  builder: (_) => _ReportForm(targetType: targetType, targetId: targetId),
);

class _ReportForm extends ConsumerStatefulWidget {
  const _ReportForm({required this.targetType, required this.targetId});

  final ReportTargetType targetType;
  final String targetId;

  @override
  ConsumerState<_ReportForm> createState() => _ReportFormState();
}

class _ReportFormState extends ConsumerState<_ReportForm> {
  final _text = TextEditingController();
  String? _quick;
  String? _error;

  @override
  void dispose() {
    _text.dispose();
    super.dispose();
  }

  Future<void> _send() async {
    final t = context.t.moderation;
    final quickLabel = _quick == null
        ? null
        : context.t['moderation.reasons.$_quick'] as String;
    final reason = composeReportReason(quickLabel, _text.text);
    if (reason == null) {
      setState(() => _error = t.reasonRequired);
      return;
    }
    try {
      await ref
          .read(moderationProvider)
          .report(
            targetType: widget.targetType,
            targetId: widget.targetId,
            reason: reason,
          );
      if (!mounted) return;
      final messenger = ScaffoldMessenger.maybeOf(context);
      Navigator.of(context).pop();
      messenger
        ?..hideCurrentSnackBar()
        ..showSnackBar(SnackBar(content: Text(t.reported)));
    } on ApiError catch (e) {
      if (mounted) _snack(context, messageFor(e));
    }
  }

  @override
  Widget build(BuildContext context) {
    final t = context.t.moderation;
    return Column(
      mainAxisSize: MainAxisSize.min,
      crossAxisAlignment: CrossAxisAlignment.stretch,
      spacing: AppSpacing.md,
      children: [
        Text(t.reportBody, style: AppTypography.body.onSurface),
        Wrap(
          spacing: AppSpacing.sm,
          runSpacing: AppSpacing.sm,
          children: [
            for (final k in reportReasonKeys)
              AppChip(
                key: ValueKey('reason-$k'),
                label: context.t['moderation.reasons.$k'] as String,
                wrap: true,
                selected: _quick == k,
                onTap: () => setState(() {
                  _quick = _quick == k ? null : k;
                  _error = null;
                }),
              ),
          ],
        ),
        AppInput(
          label: t.detailLabel,
          controller: _text,
          placeholder: t.detailHint,
          maxLength: reportReasonMax,
          errorText: _error,
          minLines: 2,
          maxLines: 4,
          keyboardType: TextInputType.multiline,
          textInputAction: TextInputAction.newline,
          textCapitalization: TextCapitalization.sentences,
          onChanged: (_) {
            if (_error != null) setState(() => _error = null);
          },
        ),
        AppButton(
          key: const ValueKey('send-report'),
          title: t.send,
          fullWidth: true,
          loadingTitle: context.t.common.processing,
          onPressed: _send,
        ),
      ],
    );
  }
}

Future<void> showBlockSheet(
  BuildContext context, {
  required String userId,
  required String name,
  required FutureOr<void> Function() onBlocked,
}) {
  final t = context.t.moderation;
  return showAppSheet<void>(
    context,
    title: t.blockTitle(name: name),
    builder: (ctx) => Consumer(
      builder: (ctx, ref, _) => Column(
        mainAxisSize: MainAxisSize.min,
        crossAxisAlignment: CrossAxisAlignment.stretch,
        spacing: AppSpacing.md,
        children: [
          Text(t.blockBody, style: AppTypography.body.onSurface),
          AppButton(
            key: const ValueKey('confirm-block'),
            title: t.blockConfirm,
            variant: ButtonVariant.danger,
            fullWidth: true,
            loadingTitle: ctx.t.common.processing,
            onPressed: () async {
              try {
                await ref.read(moderationProvider).block(userId);
                if (!ctx.mounted) return;
                Navigator.of(ctx).pop();
                if (context.mounted) _snack(context, t.blocked(name: name));
                await onBlocked();
              } on ApiError catch (e) {
                if (ctx.mounted) _snack(ctx, messageFor(e));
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
    ),
  );
}
