import 'package:ionicons/ionicons.dart';
import 'package:material_ui/material_ui.dart';

import '../api/generated/courses/models/course_summary.dart';
import '../components/ui/ui.dart';
import '../i18n/strings.g.dart';
import '../theme/theme.dart';
import '../util/format.dart';

/// Course card on Explore (wireframe S1). Tapping opens the course details.
class CourseCard extends StatelessWidget {
  const CourseCard({super.key, required this.course, this.onTap});

  final CourseSummary course;
  final VoidCallback? onTap;

  @override
  Widget build(BuildContext context) {
    final t = context.t;
    final c = course;
    final price = c.priceFromVnd;
    final source = c.priceSource;
    final priceAt = c.priceUpdatedAt;
    // One screen reader stop per card: name, status, price and "updated at" read together, then "button".
    return MergeSemantics(
      child: AppCard(
        onTap: onTap,
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          spacing: AppSpacing.sm,
          children: [
            Text(c.name, style: AppTypography.heading.onSurface),
            Text(
              t.course.areaHoles(area: c.area.name, holes: c.holes),
              style: AppTypography.body.muted,
            ),
            Wrap(
              spacing: AppSpacing.sm,
              runSpacing: AppSpacing.xs,
              crossAxisAlignment: WrapCrossAlignment.center,
              children: [
                StatusTag(
                  kind: StatusKind.course,
                  status: c.operatingStatus.toJson(),
                ),
                VerificationBadge(verified: c.partnerVerified),
              ],
            ),
            if (c.maintenanceActive)
              WarningStrip(text: t.course.maintenanceSoon),
            if (price != null)
              Text.rich(
                TextSpan(
                  style: AppTypography.body.muted,
                  children: [
                    TextSpan(text: '${t.course.priceFrom} '),
                    TextSpan(
                      text: formatVnd(price.value, t.$meta.locale),
                      style: AppTypography.bodyStrong.onSurface,
                    ),
                    TextSpan(text: t.course.perPerson),
                  ],
                ),
              )
            else
              Text(t.course.noPrice, style: AppTypography.body.muted),
            Text(
              price != null && priceAt != null && source != null
                  ? t.course.updatedAt(
                      time: formatUpdatedAt(priceAt.value),
                      source: sourceLabel(source, t),
                    )
                  : t.course.statusUpdatedAt(
                      time: formatUpdatedAt(c.statusUpdatedAt.value),
                    ),
              style: AppTypography.caption.muted,
            ),
          ],
        ),
      ),
    );
  }
}

/// "Verified partner" or "Directory info" (FR-14). Always text, never only an icon.
class VerificationBadge extends StatelessWidget {
  const VerificationBadge({super.key, required this.verified});

  final bool verified;

  @override
  Widget build(BuildContext context) {
    final t = context.t;
    final color = verified ? AppColors.primary : AppColors.textMuted;
    return Row(
      mainAxisSize: MainAxisSize.min,
      spacing: AppSpacing.xs,
      children: [
        Icon(
          verified ? Ionicons.shieldCheckmark : Ionicons.bookOutline,
          size: 16,
          color: color,
        ),
        Flexible(
          child: Text(
            verified ? t.course.verified : t.course.directory,
            style: AppTypography.caption.copyWith(
              color: color,
              fontWeight: AppTypography.bodyStrong.fontWeight,
            ),
          ),
        ),
      ],
    );
  }
}

/// Warning line with an icon, for maintenance notices.
class WarningStrip extends StatelessWidget {
  const WarningStrip({super.key, required this.text, this.child});

  final String text;

  /// Extra lines under the text, for example the notice dates.
  final Widget? child;

  @override
  Widget build(BuildContext context) {
    return Container(
      width: double.infinity,
      padding: const EdgeInsets.symmetric(
        horizontal: AppSpacing.md,
        vertical: AppSpacing.sm,
      ),
      decoration: BoxDecoration(
        color: AppColors.warningSoft,
        borderRadius: BorderRadius.circular(AppRadius.tag),
      ),
      child: Row(
        crossAxisAlignment: CrossAxisAlignment.start,
        spacing: AppSpacing.sm,
        children: [
          const Padding(
            padding: EdgeInsets.only(top: 2),
            child: Icon(
              Ionicons.constructOutline,
              size: 18,
              color: AppColors.warningText,
            ),
          ),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              spacing: AppSpacing.xs,
              children: [
                Text(
                  text,
                  style: AppTypography.body.copyWith(
                    color: AppColors.warningText,
                    fontWeight: AppTypography.bodyStrong.fontWeight,
                  ),
                ),
                ?child,
              ],
            ),
          ),
        ],
      ),
    );
  }
}
