import 'package:ionicons/ionicons.dart';
import 'package:material_ui/material_ui.dart';

import '../api/generated/fly_golf_api.dart';
import '../components/ui/ui.dart';
import '../i18n/strings.g.dart';
import '../theme/theme.dart';
import '../util/format.dart';

/// Audience as text ("Lẻ ghép flight" / "Nhóm đủ người"); unknown values show as sent.
String audienceLabel(Audience audience, Translations t) {
  final raw = t['course.detail.audience.${audience.toJson()}'];
  return raw is String ? raw : audience.toJson();
}

/// Purpose as text. Purposes are configured on the server in Vietnamese, so Vietnamese uses the
/// API label; English uses the app's translation. Either falls back to the other, then the code.
String purposeLabel(String code, Translations t, [String? apiLabel]) {
  final raw = t['purpose.$code'];
  final own = raw is String ? raw : null;
  return (t.$meta.locale == AppLocale.vi ? apiLabel ?? own : own ?? apiLabel) ??
      code;
}

/// "You are the Host / have joined / asked to join", or null for other viewers.
String? viewerRoleLabel(FlightViewerRole role, Translations t) =>
    switch (role) {
      FlightViewerRole.host => t.flights.card.youHost,
      FlightViewerRole.member => t.flights.card.youMember,
      FlightViewerRole.requested => t.flights.card.youRequested,
      _ => null,
    };

/// Flight status and course request status as two separate tags (BR-06: "full" is not "confirmed").
class FlightTags extends StatelessWidget {
  const FlightTags({
    super.key,
    required this.status,
    required this.courseRequestStatus,
  });

  final FlightStatus status;
  final CourseRequestStatus? courseRequestStatus;

  @override
  Widget build(BuildContext context) {
    final request = courseRequestStatus;
    return Wrap(
      spacing: AppSpacing.sm,
      runSpacing: AppSpacing.xs,
      children: [
        StatusTag(kind: StatusKind.flight, status: status.toJson()),
        // A confirmed Flight already says "Sân đã xác nhận"; the same request tag would repeat it.
        if (request != null && status != FlightStatus.confirmed)
          StatusTag(kind: StatusKind.courseRequest, status: request.toJson()),
      ],
    );
  }
}

/// Flight card in the Flight list and on the course screen (wireframe S3).
/// [compact] drops the course line, for the block inside the course screen.
class FlightCard extends StatelessWidget {
  const FlightCard({
    super.key,
    required this.flight,
    this.onTap,
    this.compact = false,
  });

  final FlightSummary flight;
  final VoidCallback? onTap;
  final bool compact;

  @override
  Widget build(BuildContext context) {
    final t = context.t;
    final f = flight;
    final role = viewerRoleLabel(f.viewerRole, t);
    final full = f.openSlots <= 0;
    // One screen reader stop per card, read in the order shown.
    return MergeSemantics(
      child: AppCard(
        onTap: onTap,
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          spacing: AppSpacing.sm,
          children: [
            Text(
              formatTeeTime(f.teeTime.value, t),
              style: AppTypography.heading.onSurface,
            ),
            FlightTags(
              status: f.status,
              courseRequestStatus: f.courseRequestStatus,
            ),
            if (!compact)
              _Line(
                icon: Ionicons.flagOutline,
                text: '${f.course.name} · ${f.course.area.name}',
                strong: true,
              ),
            _Line(
              icon: Ionicons.peopleOutline,
              text:
                  '${audienceLabel(f.audience, t)} · '
                  '${t.flights.card.host(name: f.host.displayName)}',
            ),
            _Line(
              icon: full
                  ? Ionicons.lockClosedOutline
                  : Ionicons.personAddOutline,
              text: full
                  ? t.flights.card.full(
                      accepted: f.acceptedCount,
                      capacity: f.capacity,
                    )
                  : t.flights.card.slots(
                      open: f.openSlots,
                      accepted: f.acceptedCount,
                      capacity: f.capacity,
                    ),
              color: full ? AppColors.textMuted : AppColors.primary,
              strong: !full,
            ),
            _Line(
              icon: Ionicons.timeOutline,
              text:
                  '${t.flights.card.deadline(time: formatDeadline(f.recruitDeadline.value))}'
                  ' · ${t.flights.card.minPlayers(min: f.minPlayers)}',
              muted: true,
            ),
            if (f.belowMinimum || role != null)
              Wrap(
                spacing: AppSpacing.sm,
                runSpacing: AppSpacing.xs,
                children: [
                  if (role != null)
                    _Badge(text: role, color: AppColors.primary),
                  if (f.belowMinimum)
                    _Badge(
                      text: t.flights.card.belowMinimum,
                      color: AppColors.warningText,
                    ),
                ],
              ),
          ],
        ),
      ),
    );
  }
}

class _Line extends StatelessWidget {
  const _Line({
    required this.icon,
    required this.text,
    this.color,
    this.strong = false,
    this.muted = false,
  });

  final IconData icon;
  final String text;
  final Color? color;
  final bool strong;
  final bool muted;

  @override
  Widget build(BuildContext context) {
    final base = strong ? AppTypography.bodyStrong : AppTypography.body;
    final c = color ?? (muted ? AppColors.textMuted : AppColors.text);
    return Row(
      crossAxisAlignment: CrossAxisAlignment.start,
      spacing: AppSpacing.sm,
      children: [
        Padding(
          padding: const EdgeInsets.only(top: 2),
          child: ExcludeSemantics(
            child: Icon(icon, size: 18, color: AppColors.textMuted),
          ),
        ),
        Expanded(
          child: Text(text, style: base.copyWith(color: c)),
        ),
      ],
    );
  }
}

/// Small text label with an outline, for the viewer's role and "below minimum".
class _Badge extends StatelessWidget {
  const _Badge({required this.text, required this.color});

  final String text;
  final Color color;

  @override
  Widget build(BuildContext context) => Container(
    padding: const EdgeInsets.symmetric(horizontal: AppSpacing.sm, vertical: 2),
    decoration: BoxDecoration(
      borderRadius: BorderRadius.circular(AppRadius.tag),
      border: Border.all(color: color),
    ),
    child: Text(
      text,
      style: AppTypography.caption.copyWith(
        color: color,
        fontWeight: AppTypography.bodyStrong.fontWeight,
      ),
    ),
  );
}
