import 'dart:async';

import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import 'package:ionicons/ionicons.dart';
import 'package:material_ui/material_ui.dart';

import '../api/api_error.dart';
import '../api/generated/fly_golf_api.dart';
import '../app/router.dart';
import '../components/form_scaffold.dart';
import '../components/screen_state.dart';
import '../components/sheet.dart';
import '../components/ui/ui.dart';
import '../courses/courses.dart';
import '../i18n/strings.g.dart';
import '../moderation/report_block_sheet.dart';
import '../theme/theme.dart';
import '../util/external_apps.dart';
import '../util/format.dart';
import '../util/phone.dart';
import 'flight_card.dart';
import 'flights.dart';

part 'course_request_section.dart';

/// Longest join message and cancel reason the API accepts.
const flightTextMax = 300;

void _snack(BuildContext context, String text) {
  ScaffoldMessenger.maybeOf(context)
    ?..hideCurrentSnackBar()
    ..showSnackBar(SnackBar(content: Text(text)));
}

/// Runs a Flight action; shows [done] on success and the translated error otherwise.
/// Returns whether it succeeded. Never throws, so a `Button` simply unlocks afterwards.
/// [errorText] may replace the generic message for some errors (return null to keep it).
Future<bool> _act(
  BuildContext context,
  Future<void> Function() action, {
  String? done,
  String? Function(ApiError error)? errorText,
}) async {
  try {
    await action();
    if (context.mounted && done != null) _snack(context, done);
    return true;
  } on ApiError catch (e) {
    if (context.mounted) _snack(context, errorText?.call(e) ?? messageFor(e));
    return false;
  }
}

/// Flight details (wireframe S4). [courseId] is set when opened from the course screen, so the
/// course link goes back there instead of stacking another copy.
class FlightDetailScreen extends ConsumerWidget {
  const FlightDetailScreen({super.key, required this.flightId, this.courseId});

  final String flightId;
  final String? courseId;

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final t = context.t;
    final provider = flightDetailProvider(flightId);
    final detail = ref.watch(provider);
    final flight = detail.value;

    Future<void> refresh() async {
      try {
        await ref.read(provider.notifier).reload();
      } on ApiError catch (e) {
        if (context.mounted) _snack(context, messageFor(e));
      }
    }

    return Scaffold(
      backgroundColor: AppColors.surfaceMuted,
      appBar: plainAppBar(
        title: Text(t.flight.title),
        actions: [
          if (flight != null && detail is AsyncData)
            flight.viewerRole == FlightViewerRole.host
                ? _HostMenu(flight: flight)
                : IconButton(
                    key: const ValueKey('report-flight'),
                    tooltip: t.moderation.reportFlight,
                    icon: const Icon(Ionicons.flagOutline),
                    onPressed: () => showReportSheet(
                      context,
                      targetType: ReportTargetType.flight,
                      targetId: flight.id.value,
                      title: t.moderation.reportFlight,
                    ),
                  ),
        ],
      ),
      body: switch (detail) {
        AsyncData(:final value) => _Body(
          flight: value,
          onRefresh: refresh,
          fromCourse: courseId != null,
        ),
        AsyncError(:final error)
            when error is ApiError && error.status == 404 =>
          StateMessage(
            icon: Ionicons.eyeOffOutline,
            title: t.flight.notFoundTitle,
            message: t.flight.notFound,
            actionTitle: t.common.back,
            actionIcon: Ionicons.arrowBack,
            onAction: () =>
                context.canPop() ? context.pop() : context.go(Routes.flights),
          ),
        AsyncError(:final error) => StateMessage(
          icon: Ionicons.cloudOfflineOutline,
          title: t.screenState.errorTitle,
          message: messageFor(error),
          actionTitle: t.common.retry,
          actionIcon: Ionicons.refresh,
          actionLoadingTitle: t.common.retrying,
          onAction: () =>
              ref.refresh(provider.future).then((_) {}, onError: (_) {}),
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
        AsyncData(:final value) => _ActionBar(flight: value),
        _ => null,
      },
    );
  }
}

class _Body extends StatelessWidget {
  const _Body({
    required this.flight,
    required this.onRefresh,
    required this.fromCourse,
  });

  final FlightDetail flight;
  final Future<void> Function() onRefresh;
  final bool fromCourse;

  @override
  Widget build(BuildContext context) {
    final f = flight;
    final isHost = f.viewerRole == FlightViewerRole.host;
    final pending = f.members
        .where((m) => m.status == MemberStatus.requested)
        .toList();
    return RefreshIndicator(
      onRefresh: onRefresh,
      child: ListView(
        physics: const AlwaysScrollableScrollPhysics(),
        padding: const EdgeInsets.all(AppSpacing.lg),
        children: [
          for (final w in [
            _Header(flight: f, fromCourse: fromCourse),
            ?_Banner.of(context, f),
            ?CourseRequestSection.of(f),
            _InfoCard(flight: f),
            if (isHost && pending.isNotEmpty)
              _RequestsCard(flight: f, requests: pending),
            _MembersCard(flight: f),
          ])
            Padding(
              padding: const EdgeInsets.only(bottom: AppSpacing.md),
              // Own node per block so the screen reader does not merge them into one item.
              child: Semantics(container: true, child: w),
            ),
        ],
      ),
    );
  }
}

class _Header extends StatelessWidget {
  const _Header({required this.flight, required this.fromCourse});

  final FlightDetail flight;
  final bool fromCourse;

  @override
  Widget build(BuildContext context) {
    final t = context.t;
    final f = flight;
    final confirmed =
        f.status == FlightStatus.confirmed ||
        f.courseRequestStatus == CourseRequestStatus.confirmed;
    final courseId = f.course.id.value;
    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      spacing: AppSpacing.sm,
      children: [
        FlightTags(
          status: f.status,
          courseRequestStatus: f.courseRequestStatus,
        ),
        Semantics(
          header: true,
          child: Text(
            formatTeeTime(f.teeTime.value, t),
            style: AppTypography.title.onSurface,
          ),
        ),
        Text(
          confirmed ? t.flight.teeTimeConfirmed : t.flight.teeTimeEstimated,
          style: AppTypography.caption.muted,
        ),
        Semantics(
          button: true,
          label: t.flight.info.openCourse(name: f.course.name),
          excludeSemantics: true,
          child: InkWell(
            borderRadius: BorderRadius.circular(AppRadius.tag),
            onTap: () => fromCourse && context.canPop()
                ? context.pop()
                : context.go(Routes.course(courseId)),
            child: Padding(
              padding: const EdgeInsets.symmetric(vertical: AppSpacing.xs),
              child: Row(
                spacing: AppSpacing.sm,
                children: [
                  const Icon(
                    Ionicons.flagOutline,
                    size: 20,
                    color: AppColors.primary,
                  ),
                  Expanded(
                    child: Text(
                      '${f.course.name} · ${f.course.area.name}',
                      style: AppTypography.bodyStrong.copyWith(
                        color: AppColors.primary,
                      ),
                    ),
                  ),
                  const Icon(
                    Ionicons.chevronForward,
                    size: 18,
                    color: AppColors.primary,
                  ),
                ],
              ),
            ),
          ),
        ),
      ],
    );
  }
}

/// One status line under the header, by the viewer's role and the Flight state.
class _Banner extends StatelessWidget {
  const _Banner({required this.text, this.detail, this.tone = _Tone.info});

  final String text;
  final String? detail;
  final _Tone tone;

  static Widget? of(BuildContext context, FlightDetail f) {
    final t = context.t.flight.banner;
    final cancelledAt = f.cancelledAt;
    final reason = f.cancelReason;
    if (f.status == FlightStatus.cancelled) {
      return _Banner(
        text: cancelledAt == null
            ? context.t.statusTag.flight.cancelled
            : t.cancelled(time: formatDeadline(cancelledAt.value)),
        detail: reason == null || reason.isEmpty
            ? null
            : t.cancelReason(reason: reason),
        tone: _Tone.danger,
      );
    }
    final recordedAt = f.attendanceRecordedAt;
    final recordedBy = f.attendanceRecordedBy;
    if (f.status == FlightStatus.completed) {
      return _Banner(
        text: t.completed,
        detail: recordedAt == null
            ? null
            : t.attendanceRecorded(
                name: recordedBy?.displayName ?? '',
                time: formatDeadline(recordedAt.value),
              ),
        tone: _Tone.success,
      );
    }
    // After the tee time the Host still has to record who played (BR-12).
    if (f.allowedActions.contains(FlightAction.recordAttendance) &&
        recordedAt == null) {
      return _Banner(text: t.attendanceDue, tone: _Tone.warning);
    }
    final open =
        f.status == FlightStatus.recruiting || f.status == FlightStatus.ready;
    final can = f.allowedActions.toSet();
    return switch (f.viewerRole) {
      FlightViewerRole.requested => _Banner(text: t.requested),
      FlightViewerRole.member => _Banner(text: t.member, tone: _Tone.success),
      // Recruiting closed by the Host: the API no longer offers "close".
      FlightViewerRole.host
          when open && !can.contains(FlightAction.closeRecruitment) =>
        _Banner(text: t.closed, tone: _Tone.warning),
      FlightViewerRole.none when open && f.openSlots <= 0 => _Banner(
        text: t.full,
        tone: _Tone.warning,
      ),
      FlightViewerRole.none
          when open && !can.contains(FlightAction.requestJoin) =>
        _Banner(text: t.closed, tone: _Tone.warning),
      _ => null,
    };
  }

  @override
  Widget build(BuildContext context) {
    final (bg, fg, icon) = switch (tone) {
      _Tone.info => (
        AppColors.surface,
        AppColors.text,
        Ionicons.informationCircleOutline,
      ),
      _Tone.success => (
        AppColors.primarySoft,
        AppColors.primary,
        Ionicons.checkmarkCircleOutline,
      ),
      _Tone.warning => (
        AppColors.warningSoft,
        AppColors.warningText,
        Ionicons.alertCircleOutline,
      ),
      _Tone.danger => (
        AppColors.surface,
        AppColors.danger,
        Ionicons.closeCircleOutline,
      ),
    };
    return Container(
      padding: const EdgeInsets.all(AppSpacing.md),
      decoration: BoxDecoration(
        color: bg,
        borderRadius: BorderRadius.circular(AppRadius.card),
        border: Border.all(
          color: tone == _Tone.danger ? AppColors.danger : AppColors.border,
        ),
      ),
      child: Row(
        crossAxisAlignment: CrossAxisAlignment.start,
        spacing: AppSpacing.sm,
        children: [
          ExcludeSemantics(child: Icon(icon, size: 20, color: fg)),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              spacing: AppSpacing.xs,
              children: [
                Text(text, style: AppTypography.bodyStrong.copyWith(color: fg)),
                if (detail != null)
                  Text(detail!, style: AppTypography.body.onSurface),
              ],
            ),
          ),
        ],
      ),
    );
  }
}

enum _Tone { info, success, warning, danger }

class _SectionTitle extends StatelessWidget {
  const _SectionTitle(this.text);

  final String text;

  @override
  Widget build(BuildContext context) => Semantics(
    header: true,
    child: Text(text, style: AppTypography.heading.onSurface),
  );
}

class _InfoRow extends StatelessWidget {
  const _InfoRow({required this.label, required this.value});

  final String label;
  final String value;

  @override
  Widget build(BuildContext context) => MergeSemantics(
    child: Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      spacing: 2,
      children: [
        Text(label, style: AppTypography.caption.muted),
        Text(value, style: AppTypography.body.onSurface),
      ],
    ),
  );
}

class _InfoCard extends ConsumerWidget {
  const _InfoCard({required this.flight});

  final FlightDetail flight;

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final t = context.t;
    final f = flight;
    final purposes = ref.watch(flightPurposesProvider).value ?? const [];
    String? apiLabel;
    for (final p in purposes) {
      if (p.code.value == f.purpose.value) apiLabel = p.label;
    }
    final description = f.description;
    return AppCard(
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        spacing: AppSpacing.md,
        children: [
          _InfoRow(
            label: t.flight.info.audience,
            value: audienceLabel(f.audience, t),
          ),
          _InfoRow(
            label: t.flight.info.players,
            value: [
              t.flight.info.playersValue(
                accepted: f.acceptedCount,
                capacity: f.capacity,
                min: f.minPlayers,
              ),
              if (f.companionsCount > 0)
                t.flight.info.companions(count: f.companionsCount),
            ].join('\n'),
          ),
          if (f.belowMinimum && f.status != FlightStatus.cancelled)
            Text(
              t.flight.info.belowMinimum,
              style: AppTypography.body.copyWith(color: AppColors.warningText),
            ),
          _InfoRow(
            label: t.flight.info.deadline,
            value: formatDeadline(f.recruitDeadline.value),
          ),
          _InfoRow(
            label: t.flight.info.purpose,
            value: purposeLabel(f.purpose.value, t, apiLabel),
          ),
          if (description != null && description.trim().isNotEmpty)
            _InfoRow(label: t.flight.info.description, value: description),
        ],
      ),
    );
  }
}

String _handicap(num? h, Translations t) => h == null
    ? t.flight.requests.noHandicap
    : t.flight.requests.handicap(
        value: h % 1 == 0 ? h.toInt().toString() : h.toString(),
      );

/// Host only: pending join requests with Accept / Decline. While one card is sending, both of its
/// buttons are locked so a second tap cannot send another decision.
class _RequestsCard extends ConsumerStatefulWidget {
  const _RequestsCard({required this.flight, required this.requests});

  final FlightDetail flight;
  final List<FlightMember> requests;

  @override
  ConsumerState<_RequestsCard> createState() => _RequestsCardState();
}

class _RequestsCardState extends ConsumerState<_RequestsCard> {
  final _busy = <String>{};

  Future<void> _decide(FlightMember m, bool accept) async {
    final id = m.id.value;
    if (_busy.contains(id)) return;
    setState(() => _busy.add(id));
    final n = ref.read(flightDetailProvider(widget.flight.id.value).notifier);
    final t = context.t.flight.requests;
    final name = m.user.displayName;
    await _act(
      context,
      () => accept ? n.accept(id) : n.decline(id),
      done: accept ? t.accepted(name: name) : t.declined(name: name),
    );
    if (mounted) setState(() => _busy.remove(id));
  }

  @override
  Widget build(BuildContext context) {
    final t = context.t;
    return AppCard(
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        spacing: AppSpacing.md,
        children: [
          _SectionTitle(t.flight.requests.title(count: widget.requests.length)),
          for (final m in widget.requests)
            Semantics(
              container: true,
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.stretch,
                spacing: AppSpacing.sm,
                children: [
                  _Person(
                    member: m,
                    subtitle: [
                      _handicap(m.handicap, t),
                      t.flight.requests.sentAt(
                        time: formatDeadline(m.requestedAt.value),
                      ),
                    ].join(' · '),
                  ),
                  if ((m.message ?? '').trim().isNotEmpty)
                    Container(
                      padding: const EdgeInsets.all(AppSpacing.md),
                      decoration: BoxDecoration(
                        color: AppColors.surfaceMuted,
                        borderRadius: BorderRadius.circular(AppRadius.input),
                      ),
                      child: Text(
                        m.message!.trim(),
                        style: AppTypography.body.onSurface,
                      ),
                    ),
                  Row(
                    spacing: AppSpacing.sm,
                    children: [
                      Expanded(
                        child: AppButton(
                          key: ValueKey('decline-${m.id.value}'),
                          title: t.flight.requests.decline,
                          variant: ButtonVariant.secondary,
                          size: ButtonSize.sm,
                          disabled: _busy.contains(m.id.value),
                          onPressed: () => _decide(m, false),
                        ),
                      ),
                      Expanded(
                        child: AppButton(
                          key: ValueKey('accept-${m.id.value}'),
                          title: t.flight.requests.accept,
                          size: ButtonSize.sm,
                          disabled: _busy.contains(m.id.value),
                          onPressed: () => _decide(m, true),
                        ),
                      ),
                    ],
                  ),
                ],
              ),
            ),
        ],
      ),
    );
  }
}

class _Person extends StatelessWidget {
  const _Person({
    required this.member,
    this.subtitle,
    this.tags = const [],
    this.trailing,
  });

  final FlightMember member;
  final String? subtitle;
  final List<String> tags;

  /// Button after the name (member actions); kept out of the merged label so it stays tappable.
  final Widget? trailing;

  @override
  Widget build(BuildContext context) {
    final u = member.user;
    final person = MergeSemantics(
      child: Row(
        spacing: AppSpacing.md,
        children: [
          // The name is read from the text next to it.
          ExcludeSemantics(
            child: Avatar(name: u.displayName, imageUrl: u.avatarUrl),
          ),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              spacing: 2,
              children: [
                Text.rich(
                  TextSpan(
                    text: u.displayName,
                    style: AppTypography.bodyStrong.onSurface,
                    children: [
                      for (final tag in tags)
                        TextSpan(
                          text: ' · $tag',
                          style: AppTypography.body.copyWith(
                            color: AppColors.primary,
                          ),
                        ),
                    ],
                  ),
                ),
                if (subtitle != null)
                  Text(subtitle!, style: AppTypography.caption.muted),
              ],
            ),
          ),
        ],
      ),
    );
    if (trailing == null) return person;
    return Row(
      children: [
        Expanded(child: person),
        trailing!,
      ],
    );
  }
}

/// After blocking someone: blocking the Host hides the whole Flight from the viewer (the API
/// answers 404), so leave it; otherwise read the Flight again.
Future<void> _afterBlock(
  BuildContext context,
  WidgetRef ref,
  FlightDetail f,
  FlightMember blocked,
) async {
  final provider = flightDetailProvider(f.id.value);
  if (blocked.isHost) {
    if (context.mounted) {
      context.canPop() ? context.pop() : context.go(Routes.flights);
    }
    ref.invalidate(provider);
    unawaited(ref.read(flightSearchProvider.notifier).refresh());
    return;
  }
  try {
    await ref.read(provider.notifier).reload();
  } on ApiError catch (_) {}
}

/// Accepted members. Phone numbers follow BR-10: shown only to members, and only when the person
/// agreed to share; otherwise the reason is shown instead.
class _MembersCard extends ConsumerWidget {
  const _MembersCard({required this.flight});

  final FlightDetail flight;

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final t = context.t;
    final f = flight;
    final members =
        f.members
            .where(
              (m) =>
                  m.status == MemberStatus.accepted ||
                  m.status == MemberStatus.attended ||
                  m.status == MemberStatus.noShow,
            )
            .toList()
          ..sort((a, b) => (b.isHost ? 1 : 0) - (a.isHost ? 1 : 0));
    final me = f.viewer.memberId?.value;
    return AppCard(
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        spacing: AppSpacing.md,
        children: [
          _SectionTitle(
            t.flight.members.title(
              accepted: f.acceptedCount,
              capacity: f.capacity,
            ),
          ),
          for (final m in members)
            Semantics(
              container: true,
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.stretch,
                spacing: AppSpacing.xs,
                children: [
                  _Person(
                    member: m,
                    trailing: m.id.value == me
                        ? null
                        : IconButton(
                            key: ValueKey('member-actions-${m.id.value}'),
                            tooltip: t.moderation.memberActions(
                              name: m.user.displayName,
                            ),
                            icon: const Icon(
                              Ionicons.ellipsisHorizontal,
                              color: AppColors.textMuted,
                            ),
                            onPressed: () => showMemberActions(
                              context,
                              userId: m.user.id.value,
                              name: m.user.displayName,
                              onBlocked: () => _afterBlock(context, ref, f, m),
                            ),
                          ),
                    subtitle: _handicap(m.handicap, t),
                    tags: [
                      if (m.isHost) t.flight.members.host,
                      if (m.id.value == me) t.flight.members.you,
                      if (m.status == MemberStatus.attended)
                        t.flight.members.attended,
                      if (m.status == MemberStatus.noShow)
                        t.flight.members.noShow,
                    ],
                  ),
                  if (m.id.value != me) _PhoneLine(member: m),
                ],
              ),
            ),
        ],
      ),
    );
  }
}

class _PhoneLine extends ConsumerWidget {
  const _PhoneLine({required this.member});

  final FlightMember member;

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final t = context.t;
    final phone = member.phone;
    if (phone != null && phone.isNotEmpty) {
      return Align(
        alignment: Alignment.centerLeft,
        child: AppButton(
          title: t.flight.members.call(phone: formatPhone(phone)),
          icon: Ionicons.callOutline,
          variant: ButtonVariant.ghost,
          size: ButtonSize.sm,
          onPressed: () async {
            final ok = await ref.read(externalLauncherProvider)(
              phoneUri(phone),
            );
            if (!ok && context.mounted) {
              _snack(context, t.flight.members.callError);
            }
          },
        ),
      );
    }
    final reason = member.phoneHiddenReason;
    if (reason == null) return const SizedBox.shrink();
    final text = t['flight.members.hidden.${reason.toJson()}'];
    return Text(
      text is String ? text : reason.toJson(),
      style: AppTypography.caption.muted,
    );
  }
}

/// Main buttons at the bottom, from `allowedActions` (the API decides, the app only shows).
class _ActionBar extends ConsumerWidget {
  const _ActionBar({required this.flight});

  final FlightDetail flight;

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final t = context.t;
    final can = flight.allowedActions.toSet();
    final n = ref.read(flightDetailProvider(flight.id.value).notifier);
    final buttons = <Widget>[
      if (can.contains(FlightAction.requestJoin))
        AppButton(
          title: t.flight.action.requestJoin,
          icon: Ionicons.personAddOutline,
          fullWidth: true,
          // Opening a sheet is not an action to wait for: the button must not spin while it is open.
          onPressed: () => unawaited(_showJoinSheet(context, n)),
        ),
      if (can.contains(FlightAction.cancelJoinRequest))
        AppButton(
          title: t.flight.action.cancelRequest,
          variant: ButtonVariant.secondary,
          fullWidth: true,
          loadingTitle: t.common.processing,
          onPressed: () => _act(
            context,
            n.cancelJoinRequest,
            done: t.flight.cancelRequest.done,
          ),
        ),
      if (can.contains(FlightAction.recordAttendance))
        AppButton(
          key: const ValueKey('record-attendance'),
          title: flight.attendanceRecordedAt == null
              ? t.flight.action.recordAttendance
              : t.flight.action.editAttendance,
          icon: Ionicons.clipboardOutline,
          fullWidth: true,
          onPressed: () => context.go(
            '${GoRouterState.of(context).matchedLocation}/attendance',
          ),
        ),
      if (can.contains(FlightAction.withdraw))
        AppButton(
          title: t.flight.action.withdraw,
          variant: ButtonVariant.secondary,
          fullWidth: true,
          onPressed: () =>
              unawaited(_showWithdrawSheet(context, ref, flight, n)),
        ),
    ];
    if (buttons.isEmpty) return const SizedBox.shrink();
    return BottomBar(children: buttons);
  }
}

Future<void> _showJoinSheet(BuildContext context, FlightDetailNotifier n) {
  final t = context.t;
  return showAppSheet<void>(
    context,
    title: t.flight.join.title,
    builder: (ctx) => _TextSheet(
      label: t.flight.join.messageLabel,
      hint: t.flight.join.messageHint,
      submit: t.flight.join.send,
      required: false,
      onSubmit: (text) =>
          _act(ctx, () => n.requestJoin(text), done: t.flight.join.sent),
    ),
  );
}

Future<void> _showWithdrawSheet(
  BuildContext context,
  WidgetRef ref,
  FlightDetail f,
  FlightDetailNotifier n,
) {
  final t = context.t;
  // The course's cancellation policy for this audience, when the course is already loaded.
  String? policy;
  final course = ref.read(courseDetailProvider(f.course.id.value)).value;
  for (final c in course?.audienceConfigs ?? const <AudienceConfig>[]) {
    if (c.audience == f.audience) policy = c.cancellationPolicyText;
  }
  return showAppSheet<void>(
    context,
    title: t.flight.withdraw.title,
    builder: (ctx) => _TextSheet(
      body: [
        t.flight.withdraw.body,
        if (policy != null && policy.isNotEmpty)
          t.flight.withdraw.policy(policy: policy),
      ].join('\n\n'),
      label: t.flight.withdraw.reasonLabel,
      hint: t.flight.withdraw.reasonHint,
      submit: t.flight.withdraw.confirm,
      required: false,
      danger: true,
      onSubmit: (text) =>
          _act(ctx, () => n.withdraw(text), done: t.flight.withdraw.done),
    ),
  );
}

/// Host menu in the app bar: close recruiting, reopen, cancel. Shown only when one is allowed.
class _HostMenu extends ConsumerWidget {
  const _HostMenu({required this.flight});

  final FlightDetail flight;

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final t = context.t;
    final can = flight.allowedActions.toSet();
    final n = ref.read(flightDetailProvider(flight.id.value).notifier);
    final items = <(FlightAction, String, IconData)>[
      if (can.contains(FlightAction.edit))
        (FlightAction.edit, t.flight.action.edit, Ionicons.createOutline),
      if (can.contains(FlightAction.closeRecruitment))
        (
          FlightAction.closeRecruitment,
          t.flight.action.close,
          Ionicons.lockClosedOutline,
        ),
      if (can.contains(FlightAction.reopenRecruitment))
        (
          FlightAction.reopenRecruitment,
          t.flight.action.reopen,
          Ionicons.lockOpenOutline,
        ),
      if (can.contains(FlightAction.cancelFlight))
        (
          FlightAction.cancelFlight,
          t.flight.action.cancel,
          Ionicons.closeCircleOutline,
        ),
    ];
    if (items.isEmpty) return const SizedBox.shrink();
    return PopupMenuButton<FlightAction>(
      tooltip: t.flight.action.menu,
      icon: const Icon(Ionicons.ellipsisVertical),
      color: AppColors.surface,
      onSelected: (a) => switch (a) {
        // Edit opens under the current details route so Back returns here.
        FlightAction.edit => context.go(
          '${GoRouterState.of(context).matchedLocation}/edit',
        ),
        FlightAction.closeRecruitment => showAppSheet<void>(
          context,
          title: t.flight.close.title,
          builder: (ctx) => _ConfirmSheet(
            body: t.flight.close.body,
            confirm: t.flight.close.confirm,
            onConfirm: () =>
                _act(ctx, n.closeRecruitment, done: t.flight.close.done),
          ),
        ),
        // Reopening drops the course confirmation, so it is confirmed first.
        FlightAction.reopenRecruitment => showAppSheet<void>(
          context,
          title: t.flight.reopen.title,
          builder: (ctx) => _ConfirmSheet(
            body: t.flight.reopen.body,
            confirm: t.flight.reopen.confirm,
            onConfirm: () =>
                _act(ctx, n.reopenRecruitment, done: t.flight.reopen.done),
          ),
        ),
        FlightAction.cancelFlight => showAppSheet<void>(
          context,
          title: t.flight.cancel.title,
          builder: (ctx) => _TextSheet(
            body: t.flight.cancel.body,
            label: t.flight.cancel.reasonLabel,
            hint: t.flight.cancel.reasonHint,
            submit: t.flight.cancel.confirm,
            required: true,
            requiredError: t.flight.cancel.reasonRequired,
            danger: true,
            onSubmit: (text) =>
                _act(ctx, () => n.cancel(text), done: t.flight.cancel.done),
          ),
        ),
        _ => null,
      },
      itemBuilder: (_) => [
        for (final (a, label, icon) in items)
          PopupMenuItem(
            value: a,
            child: Row(
              spacing: AppSpacing.md,
              children: [
                Icon(
                  icon,
                  size: 20,
                  color: a == FlightAction.cancelFlight
                      ? AppColors.danger
                      : AppColors.text,
                ),
                Flexible(
                  child: Text(
                    label,
                    style: AppTypography.body.copyWith(
                      color: a == FlightAction.cancelFlight
                          ? AppColors.danger
                          : AppColors.text,
                    ),
                  ),
                ),
              ],
            ),
          ),
      ],
    );
  }
}

/// Confirmation sheet: text, then "No" and the confirm button. Closes itself when [onConfirm]
/// succeeds; stays open on error so the user can try again.
class _ConfirmSheet extends StatelessWidget {
  const _ConfirmSheet({
    required this.body,
    required this.confirm,
    required this.onConfirm,
    this.danger = false,
  });

  final String body;
  final String confirm;
  final bool danger;
  final Future<bool> Function() onConfirm;

  @override
  Widget build(BuildContext context) {
    final t = context.t;
    return Column(
      mainAxisSize: MainAxisSize.min,
      crossAxisAlignment: CrossAxisAlignment.stretch,
      spacing: AppSpacing.md,
      children: [
        Text(body, style: AppTypography.body.onSurface),
        AppButton(
          title: confirm,
          variant: danger ? ButtonVariant.danger : ButtonVariant.primary,
          fullWidth: true,
          loadingTitle: t.common.processing,
          onPressed: () async {
            if (await onConfirm() && context.mounted) {
              Navigator.of(context).pop();
            }
          },
        ),
        AppButton(
          title: t.flight.action.keep,
          variant: ButtonVariant.ghost,
          fullWidth: true,
          onPressed: () => Navigator.of(context).pop(),
        ),
      ],
    );
  }
}

/// Sheet with one text field (join message, cancel reason), at most [flightTextMax] characters.
class _TextSheet extends StatefulWidget {
  const _TextSheet({
    required this.label,
    required this.submit,
    required this.onSubmit,
    required this.required,
    this.hint,
    this.body,
    this.requiredError,
    this.danger = false,
  });

  final String label;
  final String? hint;
  final String? body;
  final String submit;
  final bool required;
  final String? requiredError;
  final bool danger;
  final Future<bool> Function(String text) onSubmit;

  @override
  State<_TextSheet> createState() => _TextSheetState();
}

class _TextSheetState extends State<_TextSheet> {
  final _text = TextEditingController();
  String? _error;

  @override
  void dispose() {
    _text.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    return Column(
      mainAxisSize: MainAxisSize.min,
      crossAxisAlignment: CrossAxisAlignment.stretch,
      spacing: AppSpacing.md,
      children: [
        if (widget.body != null)
          Text(widget.body!, style: AppTypography.body.onSurface),
        AppInput(
          label: widget.label,
          controller: _text,
          placeholder: widget.hint,
          maxLength: flightTextMax,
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
          title: widget.submit,
          variant: widget.danger ? ButtonVariant.danger : ButtonVariant.primary,
          fullWidth: true,
          loadingTitle: context.t.common.processing,
          onPressed: () async {
            final text = _text.text.trim();
            if (widget.required && text.isEmpty) {
              setState(() => _error = widget.requiredError);
              return;
            }
            if (await widget.onSubmit(text) && context.mounted) {
              Navigator.of(context).pop();
            }
          },
        ),
      ],
    );
  }
}
