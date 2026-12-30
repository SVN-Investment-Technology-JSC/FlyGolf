import 'dart:async';

import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import 'package:ionicons/ionicons.dart';
import 'package:material_ui/material_ui.dart';

import '../api/api_error.dart';
import '../api/generated/fly_golf_api.dart';
import '../components/form_scaffold.dart';
import '../components/screen_state.dart';
import '../components/ui/ui.dart';
import '../i18n/strings.g.dart';
import '../theme/theme.dart';
import '../util/format.dart';
import 'flights.dart';

/// Members the Host records attendance for: everyone accepted, including the Host, and those
/// already recorded (when editing). Host first, then by name.
List<FlightMember> attendanceMembers(FlightDetail f) =>
    f.members
        .where(
          (m) =>
              m.status == MemberStatus.accepted ||
              m.status == MemberStatus.attended ||
              m.status == MemberStatus.noShow,
        )
        .toList()
      ..sort((a, b) {
        if (a.isHost != b.isHost) return a.isHost ? -1 : 1;
        return a.user.displayName.compareTo(b.user.displayName);
      });

/// Host records who played and who did not show (T18.S5, wireframe S6 "Ghi nhận buổi chơi").
/// One choice per member, sent once for the whole Flight. Nothing is chosen for a member not yet
/// recorded, so the Host has to decide for each person (BR-12: never assume they played).
class AttendanceScreen extends ConsumerStatefulWidget {
  const AttendanceScreen({super.key, required this.flightId});

  final String flightId;

  @override
  ConsumerState<AttendanceScreen> createState() => _AttendanceScreenState();
}

class _AttendanceScreenState extends ConsumerState<AttendanceScreen> {
  /// memberId → attended (true) or no-show (false). Missing = not chosen yet.
  Map<String, bool>? _choice;

  Map<String, bool> _initial(FlightDetail f) => {
    for (final m in attendanceMembers(f))
      if (m.status == MemberStatus.attended)
        m.id.value: true
      else if (m.status == MemberStatus.noShow)
        m.id.value: false,
  };

  void _snack(String text) {
    ScaffoldMessenger.maybeOf(context)
      ?..hideCurrentSnackBar()
      ..showSnackBar(SnackBar(content: Text(text)));
  }

  Future<void> _save(FlightDetail f) async {
    final t = context.t.attendance;
    final members = attendanceMembers(f);
    final choice = _choice ?? _initial(f);
    final provider = flightDetailProvider(widget.flightId);
    try {
      await ref.read(provider.notifier).recordAttendance({
        for (final m in members) m.id.value: choice[m.id.value]!,
      });
      if (!mounted) return;
      _snack(t.saved);
      if (context.canPop()) context.pop();
    } on ApiError catch (e) {
      if (!mounted) return;
      if (e.code == 'VALIDATION_FAILED') {
        // The member list changed meanwhile: show the current one.
        setState(() => _choice = null);
        unawaited(
          ref.read(provider.notifier).reload().then((_) {}, onError: (_) {}),
        );
        _snack(t.membersChanged);
      } else if (e.code == 'INVALID_STATE') {
        _snack(t.notAllowed);
      } else {
        _snack(messageFor(e));
      }
    }
  }

  @override
  Widget build(BuildContext context) {
    final t = context.t;
    final provider = flightDetailProvider(widget.flightId);
    final detail = ref.watch(provider);
    return Scaffold(
      backgroundColor: AppColors.surfaceMuted,
      appBar: plainAppBar(title: Text(t.attendance.title)),
      body: switch (detail) {
        AsyncData(:final value) => _form(context, value),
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
        AsyncData(:final value) => _saveBar(value),
        _ => null,
      },
    );
  }

  Widget _saveBar(FlightDetail f) {
    final t = context.t;
    final members = attendanceMembers(f);
    final choice = _choice ?? _initial(f);
    final complete =
        members.isNotEmpty &&
        members.every((m) => choice.containsKey(m.id.value));
    final allowed = f.allowedActions.contains(FlightAction.recordAttendance);
    return BottomBar(
      children: [
        AppButton(
          key: const ValueKey('save-attendance'),
          title: t.attendance.save,
          fullWidth: true,
          disabled: !complete || !allowed,
          loadingTitle: t.attendance.saving,
          onPressed: () => _save(f),
        ),
      ],
    );
  }

  Widget _form(BuildContext context, FlightDetail f) {
    final t = context.t;
    final members = attendanceMembers(f);
    final choice = _choice ?? _initial(f);
    final me = f.viewer.memberId?.value;
    final recordedAt = f.attendanceRecordedAt;
    final allowed = f.allowedActions.contains(FlightAction.recordAttendance);
    return ListView(
      padding: const EdgeInsets.all(AppSpacing.lg),
      children: [
        Text(
          '${formatTeeTime(f.teeTime.value, t)} · ${f.course.name}',
          style: AppTypography.bodyStrong.onSurface,
        ),
        const SizedBox(height: AppSpacing.xs),
        Text(
          recordedAt == null ? t.attendance.hint : t.attendance.editHint,
          style: AppTypography.body.muted,
        ),
        if (!allowed) ...[
          const SizedBox(height: AppSpacing.sm),
          Text(
            t.attendance.notAllowed,
            style: AppTypography.body.copyWith(color: AppColors.warningText),
          ),
        ],
        const SizedBox(height: AppSpacing.md),
        AppCard(
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.stretch,
            spacing: AppSpacing.lg,
            children: [
              for (final m in members)
                Semantics(
                  container: true,
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.stretch,
                    spacing: AppSpacing.sm,
                    children: [
                      Row(
                        spacing: AppSpacing.md,
                        children: [
                          ExcludeSemantics(
                            child: Avatar(
                              name: m.user.displayName,
                              imageUrl: m.user.avatarUrl,
                            ),
                          ),
                          Expanded(
                            child: Text(
                              [
                                m.user.displayName,
                                if (m.isHost) t.flight.members.host,
                                if (m.id.value == me) t.flight.members.you,
                              ].join(' · '),
                              style: AppTypography.bodyStrong.onSurface,
                            ),
                          ),
                        ],
                      ),
                      AppSegmented<bool?>(
                        key: ValueKey('attendance-${m.id.value}'),
                        semanticsLabel: t.attendance.choiceFor(
                          name: m.user.displayName,
                        ),
                        value: choice[m.id.value],
                        options: [
                          SegmentOption(true, t.attendance.attended),
                          SegmentOption(false, t.attendance.noShow),
                        ],
                        onChanged: (v) {
                          if (!allowed || v == null) return;
                          setState(() => _choice = {...choice, m.id.value: v});
                        },
                      ),
                    ],
                  ),
                ),
            ],
          ),
        ),
      ],
    );
  }
}
