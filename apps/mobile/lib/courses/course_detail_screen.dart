import 'package:cached_network_image/cached_network_image.dart';
import 'package:flutter/foundation.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import 'package:ionicons/ionicons.dart';
import 'package:material_ui/material_ui.dart';

import '../api/api_error.dart';
import '../api/generated/courses/models/audience.dart';
import '../api/generated/courses/models/audience_config.dart';
import '../api/generated/courses/models/course_detail.dart';
import '../api/generated/courses/models/course_operating_status.dart';
import '../api/generated/courses/models/maintenance_notice.dart';
import '../api/url.dart';
import '../app/providers.dart';
import '../app/router.dart';
import '../components/form_scaffold.dart';
import '../components/screen_state.dart';
import '../components/ui/ui.dart';
import '../flights/course_flights_block.dart';
import '../flights/flights.dart';
import '../i18n/strings.g.dart';
import '../theme/theme.dart';
import '../util/external_apps.dart';
import '../util/format.dart';
import 'course_card.dart';
import 'courses.dart';

/// Audiences shown in the MVP (FR-32). Teams (P1) are not shown yet.
const _shownAudiences = [Audience.singleJoin, Audience.fullGroup];

/// Course details (wireframe S2): photos, status, hours, contact, directions, reference prices by audience.
class CourseDetailScreen extends ConsumerWidget {
  const CourseDetailScreen({super.key, required this.courseId});

  final String courseId;

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final t = context.t;
    final detail = ref.watch(courseDetailProvider(courseId));
    // Errors are shown by the screen state, so the refresh itself never throws.
    Future<void> retry() {
      ref.invalidate(courseFlightsProvider(courseId));
      return ref
          .refresh(courseDetailProvider(courseId).future)
          .then((_) {}, onError: (_) {});
    }

    return Scaffold(
      backgroundColor: AppColors.surfaceMuted,
      appBar: plainAppBar(title: Text(t.course.detail.title)),
      body: switch (detail) {
        AsyncData(:final value) => _Body(course: value, onRefresh: retry),
        AsyncError(:final error)
            when error is ApiError && error.status == 404 =>
          StateMessage(
            icon: Ionicons.eyeOffOutline,
            title: t.course.detail.notFoundTitle,
            message: t.course.detail.notFoundBody,
            actionTitle: t.course.detail.backToExplore,
            actionIcon: Ionicons.arrowBack,
            onAction: () => context.go(Routes.explore),
          ),
        AsyncError(:final error) => StateMessage(
          icon: Ionicons.cloudOfflineOutline,
          title: t.course.detail.loadError,
          message: messageFor(error),
          actionTitle: t.common.retry,
          actionIcon: Ionicons.refresh,
          actionLoadingTitle: t.common.retrying,
          onAction: retry,
        ),
        _ => Center(
          child: Semantics(
            label: t.common.loading,
            liveRegion: true,
            excludeSemantics: true,
            child: const CircularProgressIndicator(),
          ),
        ),
      },
      bottomNavigationBar: switch (detail) {
        AsyncData(:final value) => _CreateFlightBar(course: value),
        _ => null,
      },
    );
  }
}

class _Body extends StatelessWidget {
  const _Body({required this.course, required this.onRefresh});

  final CourseDetail course;
  final Future<void> Function() onRefresh;

  @override
  Widget build(BuildContext context) {
    final t = context.t;
    final c = course;
    final closed = c.operatingStatus == CourseOperatingStatus.closed;
    final note = c.statusNote;
    return RefreshIndicator(
      onRefresh: onRefresh,
      child: ListView(
        physics: const AlwaysScrollableScrollPhysics(),
        padding: const EdgeInsets.only(bottom: AppSpacing.xl),
        children: [
          _Photos(course: c),
          Padding(
            padding: const EdgeInsets.all(AppSpacing.lg),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.stretch,
              spacing: AppSpacing.md,
              children: [
                for (final w in [
                  Semantics(
                    header: true,
                    child: Text(c.name, style: AppTypography.title.onSurface),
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
                  Text(
                    t.course.statusUpdatedAtSource(
                      time: formatUpdatedAt(c.statusUpdatedAt.value),
                      source: sourceLabel(c.statusSource, t),
                    ),
                    style: AppTypography.caption.muted,
                  ),
                  if (closed)
                    _Notice(
                      icon: Ionicons.closeCircleOutline,
                      color: AppColors.danger,
                      background: StatusTagColors.course['closed']!.bg,
                      title: t.course.detail.closedTitle,
                      body: note,
                    )
                  else if (note != null && note.isNotEmpty)
                    Text(note, style: AppTypography.body.onSurface),
                  for (final m in c.maintenanceNotices)
                    _MaintenanceNotice(notice: m),
                  if (!c.partnerVerified)
                    _Notice(
                      icon: Ionicons.informationCircleOutline,
                      color: AppColors.textMuted,
                      background: AppColors.surface,
                      body: t.course.detail.unverifiedNote,
                    ),
                  CourseFlightsBlock(course: CourseRef(c.id.value, c.name)),
                  _InfoCard(course: c),
                  _IntakeCard(course: c),
                  _PricesCard(configs: c.audienceConfigs),
                ])
                  // Own node per block: plain texts would otherwise merge into one long screen reader item.
                  Semantics(container: true, child: w),
              ],
            ),
          ),
        ],
      ),
    );
  }
}

class _Photos extends ConsumerStatefulWidget {
  const _Photos({required this.course});

  final CourseDetail course;

  @override
  ConsumerState<_Photos> createState() => _PhotosState();
}

class _PhotosState extends ConsumerState<_Photos> {
  int _page = 0;

  @override
  Widget build(BuildContext context) {
    final t = context.t;
    final apiUrl = ref.watch(apiUrlProvider);
    final c = widget.course;
    final photos = [
      for (final p
          in c.photos.isEmpty && c.coverPhotoUrl != null
              ? [c.coverPhotoUrl!]
              : c.photos)
        ?assetUrl(p, apiUrl),
    ];
    const height = 200.0;
    if (photos.isEmpty) {
      return Container(
        height: height * 0.6,
        color: AppColors.primarySoft,
        alignment: Alignment.center,
        child: Column(
          mainAxisSize: MainAxisSize.min,
          spacing: AppSpacing.xs,
          children: [
            const ExcludeSemantics(
              child: Icon(
                Ionicons.imageOutline,
                size: 32,
                color: AppColors.primary,
              ),
            ),
            Text(t.course.detail.noPhoto, style: AppTypography.caption.muted),
          ],
        ),
      );
    }
    return SizedBox(
      height: height,
      child: Stack(
        children: [
          PageView.builder(
            itemCount: photos.length,
            onPageChanged: (i) => setState(() => _page = i),
            itemBuilder: (_, i) => Semantics(
              image: true,
              label: t.course.detail.photo(name: c.name),
              child: CachedNetworkImage(
                imageUrl: photos[i],
                fit: BoxFit.cover,
                width: double.infinity,
                placeholder: (_, _) =>
                    const ColoredBox(color: AppColors.primarySoft),
                errorWidget: (_, _, _) => const ColoredBox(
                  color: AppColors.primarySoft,
                  child: Center(
                    child: Icon(
                      Ionicons.imageOutline,
                      color: AppColors.primary,
                    ),
                  ),
                ),
              ),
            ),
          ),
          if (photos.length > 1)
            Positioned(
              right: AppSpacing.md,
              bottom: AppSpacing.md,
              child: Container(
                padding: const EdgeInsets.symmetric(
                  horizontal: AppSpacing.sm,
                  vertical: 2,
                ),
                decoration: BoxDecoration(
                  color: AppColors.text.withValues(alpha: 0.7),
                  borderRadius: BorderRadius.circular(AppRadius.pill),
                ),
                child: Text(
                  '${_page + 1}/${photos.length}',
                  style: AppTypography.caption.copyWith(
                    color: AppColors.textOnPrimary,
                  ),
                ),
              ),
            ),
        ],
      ),
    );
  }
}

/// Boxed message with an icon: closed course, unverified course.
class _Notice extends StatelessWidget {
  const _Notice({
    required this.icon,
    required this.color,
    required this.background,
    this.title,
    this.body,
  });

  final IconData icon;
  final Color color;
  final Color background;
  final String? title;
  final String? body;

  @override
  Widget build(BuildContext context) {
    final body = this.body;
    return Container(
      padding: const EdgeInsets.all(AppSpacing.md),
      decoration: BoxDecoration(
        color: background,
        borderRadius: BorderRadius.circular(AppRadius.card),
        border: Border.all(
          color: background == AppColors.surface
              ? AppColors.border
              : background,
        ),
      ),
      child: Row(
        crossAxisAlignment: CrossAxisAlignment.start,
        spacing: AppSpacing.sm,
        children: [
          ExcludeSemantics(child: Icon(icon, size: 20, color: color)),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              spacing: AppSpacing.xs,
              children: [
                if (title != null)
                  Text(
                    title!,
                    style: AppTypography.bodyStrong.copyWith(color: color),
                  ),
                if (body != null && body.isNotEmpty)
                  Text(
                    body,
                    style: title == null
                        ? AppTypography.body.muted
                        : AppTypography.body.onSurface,
                  ),
              ],
            ),
          ),
        ],
      ),
    );
  }
}

class _MaintenanceNotice extends StatelessWidget {
  const _MaintenanceNotice({required this.notice});

  final MaintenanceNotice notice;

  @override
  Widget build(BuildContext context) {
    final t = context.t;
    final from = formatDayMonth(notice.startsAt.value);
    final ends = notice.endsAt;
    final range = ends == null
        ? t.course.detail.maintenanceFrom(from: from)
        : t.course.detail.maintenanceRange(
            from: from,
            to: formatDayMonth(ends.value),
          );
    return WarningStrip(
      text: '${notice.title} · $range',
      child: notice.message.isEmpty
          ? null
          : Text(
              notice.message,
              style: AppTypography.body.copyWith(color: AppColors.warningText),
            ),
    );
  }
}

/// Section title inside a card.
class _SectionTitle extends StatelessWidget {
  const _SectionTitle(this.text);

  final String text;

  @override
  Widget build(BuildContext context) => Semantics(
    header: true,
    child: Text(text, style: AppTypography.heading.onSurface),
  );
}

/// Icon + text line in the info card.
class _InfoRow extends StatelessWidget {
  const _InfoRow({required this.icon, required this.child});

  final IconData icon;
  final Widget child;

  @override
  Widget build(BuildContext context) => Semantics(
    container: true,
    child: Row(
      crossAxisAlignment: CrossAxisAlignment.start,
      spacing: AppSpacing.md,
      children: [
        Padding(
          padding: const EdgeInsets.only(top: 2),
          child: ExcludeSemantics(
            child: Icon(icon, size: 20, color: AppColors.textMuted),
          ),
        ),
        Expanded(child: child),
      ],
    ),
  );
}

class _InfoCard extends ConsumerWidget {
  const _InfoCard({required this.course});

  final CourseDetail course;

  void _snack(BuildContext context, String text) {
    ScaffoldMessenger.of(context)
      ..hideCurrentSnackBar()
      ..showSnackBar(SnackBar(content: Text(text)));
  }

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final t = context.t;
    final c = course;
    final phone = c.contactPhone;
    final hours = formatOpeningHours(c.openingHours, t);
    return AppCard(
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        spacing: AppSpacing.md,
        children: [
          _InfoRow(
            icon: Ionicons.locationOutline,
            child: Text(c.address, style: AppTypography.body.onSurface),
          ),
          _InfoRow(
            icon: Ionicons.flagOutline,
            child: Text(
              t.course.holes(holes: c.holes),
              style: AppTypography.body.onSurface,
            ),
          ),
          _InfoRow(
            icon: Ionicons.timeOutline,
            child: Text(
              hours.isEmpty ? t.course.detail.noOpeningHours : hours,
              style: hours.isEmpty
                  ? AppTypography.body.muted
                  : AppTypography.body.onSurface,
            ),
          ),
          if (phone != null && phone.isNotEmpty)
            Semantics(
              button: true,
              label: t.course.detail.call(phone: phone),
              excludeSemantics: true,
              child: InkWell(
                borderRadius: BorderRadius.circular(AppRadius.tag),
                onTap: () async {
                  final ok = await ref.read(externalLauncherProvider)(
                    phoneUri(phone),
                  );
                  if (!ok && context.mounted) {
                    _snack(context, t.course.detail.callError);
                  }
                },
                child: ConstrainedBox(
                  constraints: const BoxConstraints(
                    minHeight: AppSize.hitSlopMin,
                  ),
                  child: _InfoRow(
                    icon: Ionicons.callOutline,
                    child: Text(
                      phone,
                      style: AppTypography.body.copyWith(
                        color: AppColors.primary,
                        fontWeight: AppTypography.bodyStrong.fontWeight,
                        decoration: TextDecoration.underline,
                        decorationColor: AppColors.primary,
                      ),
                    ),
                  ),
                ),
              ),
            ),
          AppButton(
            title: t.course.detail.directions,
            icon: Ionicons.navigateOutline,
            variant: ButtonVariant.secondary,
            fullWidth: true,
            semanticsHint: t.course.detail.directionsHint,
            onPressed: () async {
              final ok = await launchFirst(
                ref.read(externalLauncherProvider),
                directionsUris(
                  latitude: c.latitude.toDouble(),
                  longitude: c.longitude.toDouble(),
                  name: c.name,
                  platform: defaultTargetPlatform,
                ),
              );
              if (!ok && context.mounted) {
                _snack(context, t.course.detail.directionsError);
              }
            },
          ),
        ],
      ),
    );
  }
}

class _IntakeCard extends StatelessWidget {
  const _IntakeCard({required this.course});

  final CourseDetail course;

  @override
  Widget build(BuildContext context) {
    final t = context.t;
    final windows = formatOpeningHours(course.intakeWindows, t);
    return AppCard(
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        spacing: AppSpacing.sm,
        children: [
          _SectionTitle(t.course.detail.intakeTitle),
          if (windows.isNotEmpty)
            Semantics(
              container: true,
              child: Text(windows, style: AppTypography.body.onSurface),
            ),
          Semantics(
            container: true,
            child: Text(
              t.course.detail.intakeNote,
              style: AppTypography.body.muted,
            ),
          ),
        ],
      ),
    );
  }
}

class _PricesCard extends StatefulWidget {
  const _PricesCard({required this.configs});

  final List<AudienceConfig> configs;

  @override
  State<_PricesCard> createState() => _PricesCardState();
}

class _PricesCardState extends State<_PricesCard> {
  Audience? _selected;

  @override
  Widget build(BuildContext context) {
    final t = context.t;
    final configs = [
      for (final a in _shownAudiences)
        ...widget.configs.where((c) => c.audience == a).take(1),
    ];
    String label(Audience a) {
      final raw = t['course.detail.audience.${a.toJson()}'];
      return raw is String ? raw : a.toJson();
    }

    final selected =
        configs.where((c) => c.audience == _selected).firstOrNull ??
        configs.firstOrNull;
    return AppCard(
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        spacing: AppSpacing.md,
        children: [
          _SectionTitle(t.course.detail.pricesTitle),
          if (selected == null)
            Text(t.course.detail.noPrices, style: AppTypography.body.muted)
          else ...[
            if (configs.length > 1)
              AppSegmented<Audience>(
                options: [
                  for (final c in configs)
                    SegmentOption(c.audience, label(c.audience)),
                ],
                value: selected.audience,
                onChanged: (a) => setState(() => _selected = a),
              ),
            _ConfigDetails(config: selected),
          ],
        ],
      ),
    );
  }
}

class _ConfigDetails extends StatelessWidget {
  const _ConfigDetails({required this.config});

  final AudienceConfig config;

  @override
  Widget build(BuildContext context) {
    final t = context.t;
    final c = config;
    final price = c.referencePricePerPersonVnd;
    Widget row(String name, String value, {bool strong = false}) =>
        MergeSemantics(
          child: Row(
            crossAxisAlignment: CrossAxisAlignment.start,
            spacing: AppSpacing.md,
            children: [
              SizedBox(
                width: 112,
                child: Text(name, style: AppTypography.body.muted),
              ),
              Expanded(
                child: Text(
                  value,
                  style: strong
                      ? AppTypography.bodyStrong.onSurface
                      : AppTypography.body.onSurface,
                ),
              ),
            ],
          ),
        );
    String orNone(String? v) =>
        v == null || v.isEmpty ? t.course.detail.none : v;
    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      spacing: AppSpacing.sm,
      children: [
        row(
          t.course.detail.price,
          price == null
              ? t.course.noPrice
              : t.course.detail.pricePerPerson(
                  price: formatVnd(price.value, t.$meta.locale),
                ),
          strong: price != null,
        ),
        row(
          t.course.detail.players,
          t.course.detail.playersRange(min: c.minPlayers, max: c.maxPlayers),
        ),
        row(t.course.detail.eligibility, orNone(c.eligibilityText)),
        row(t.course.detail.cancellation, orNone(c.cancellationPolicyText)),
        Text(
          t.course.detail.configUpdatedAt(
            time: formatUpdatedAt(c.updatedAt.value),
            source: sourceLabel(c.source, t),
          ),
          style: AppTypography.caption.muted,
        ),
      ],
    );
  }
}

/// Main button at the bottom (thumb reach). Disabled with a reason when the course is closed.
class _CreateFlightBar extends StatelessWidget {
  const _CreateFlightBar({required this.course});

  final CourseDetail course;

  @override
  Widget build(BuildContext context) {
    final t = context.t;
    final closed = course.operatingStatus == CourseOperatingStatus.closed;
    return Container(
      decoration: const BoxDecoration(
        color: AppColors.surface,
        border: Border(top: BorderSide(color: AppColors.border)),
      ),
      child: SafeArea(
        top: false,
        child: Padding(
          padding: const EdgeInsets.all(AppSpacing.lg),
          child: Column(
            mainAxisSize: MainAxisSize.min,
            crossAxisAlignment: CrossAxisAlignment.stretch,
            spacing: AppSpacing.sm,
            children: [
              if (closed)
                Text(
                  t.course.detail.closedNoFlight,
                  textAlign: TextAlign.center,
                  style: AppTypography.body.muted,
                ),
              AppButton(
                title: t.course.detail.createFlight,
                icon: Ionicons.addCircleOutline,
                fullWidth: true,
                disabled: closed,
                semanticsHint: closed ? t.course.detail.closedNoFlight : null,
                onPressed: () =>
                    context.go(Routes.createFlightAt(course.id.value)),
              ),
            ],
          ),
        ),
      ),
    );
  }
}
