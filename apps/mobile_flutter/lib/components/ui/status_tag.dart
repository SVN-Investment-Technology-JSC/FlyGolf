import 'package:material_ui/material_ui.dart';

import '../../i18n/strings.g.dart';
import '../../theme/theme.dart';

enum StatusKind { flight, courseRequest }

/// Tag trạng thái. `status` nhận thẳng giá trị enum từ API (`flight.status`, `courseRequest.status`).
/// Tag luôn có chữ, không chỉ dùng màu (BRD v4; tách "Đủ người" với "Sân đã xác nhận", BR-06).
class StatusTag extends StatelessWidget {
  const StatusTag({super.key, required this.kind, required this.status});

  final StatusKind kind;
  final String status;

  @override
  Widget build(BuildContext context) {
    final t = context.t;
    final colors = kind == StatusKind.flight
        ? StatusTagColors.flight[status]
        : StatusTagColors.courseRequest[status];
    final raw = t['statusTag.${kind.name}.$status'];
    final label = raw is String ? raw : status;
    final bg = colors?.bg ?? AppColors.surfaceMuted;
    final fg = colors?.fg ?? AppColors.textMuted;
    // Tag nền nhạt cần viền để không lẫn vào thẻ trắng. Tag khác dùng viền cùng màu nền
    // để mọi tag cao bằng nhau.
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
