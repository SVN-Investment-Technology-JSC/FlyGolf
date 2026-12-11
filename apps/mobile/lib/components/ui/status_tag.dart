import 'package:material_ui/material_ui.dart';

import '../../i18n/strings.g.dart';
import '../../theme/theme.dart';

enum StatusKind { flight, courseRequest, course }

/// Status tag. `status` takes the enum value from the API directly (`flight.status`, `courseRequest.status`,
/// `course.operatingStatus`).
/// Tags always have text, not only color (BRD v4; separates "Full" from "Course confirmed", BR-06).
class StatusTag extends StatelessWidget {
  const StatusTag({super.key, required this.kind, required this.status});

  final StatusKind kind;
  final String status;

  @override
  Widget build(BuildContext context) {
    final t = context.t;
    final colors = switch (kind) {
      StatusKind.flight => StatusTagColors.flight[status],
      StatusKind.courseRequest => StatusTagColors.courseRequest[status],
      StatusKind.course => StatusTagColors.course[status],
    };
    final raw = t['statusTag.${kind.name}.$status'];
    final label = raw is String ? raw : status;
    final bg = colors?.bg ?? AppColors.surfaceMuted;
    final fg = colors?.fg ?? AppColors.textMuted;
    // Light-background tags need a border so they do not blend into white cards. Other tags use a border the same color as the background
    // so all tags have the same height.
    final border = bg == AppColors.surfaceMuted ? AppColors.border : bg;

    return Semantics(
      label: t.statusTag.a11y(label: label),
      excludeSemantics: true,
      child: Container(
        padding: const EdgeInsets.symmetric(
          horizontal: AppSpacing.sm,
          vertical: AppSpacing.xs,
        ),
        decoration: BoxDecoration(
          color: bg,
          borderRadius: BorderRadius.circular(AppRadius.tag),
          border: Border.all(color: border),
        ),
        child: Text(
          label,
          maxLines: 1,
          style: AppTypography.tag.copyWith(color: fg),
        ),
      ),
    );
  }
}
