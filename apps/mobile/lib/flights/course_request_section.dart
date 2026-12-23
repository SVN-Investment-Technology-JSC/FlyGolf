part of 'flight_detail_screen.dart';

/// Flight states in which "no course request yet" is still worth showing.
bool _courseRequestOpen(FlightStatus s) =>
    s == FlightStatus.recruiting ||
    s == FlightStatus.ready ||
    s == FlightStatus.confirmed;

CourseRequestStatusValue? _requestValue(CourseRequestBrief? r) =>
    switch (r?.status) {
      CourseRequestStatusKnown(:final value) => value,
      _ => null,
    };

/// Runs a course request action. A 409 `INVALID_STATE` means the request changed meanwhile (the
/// notifier reloads the Flight): it gets its own message and still counts as done, so the open
/// sheet closes and the user sees the fresh state instead of retrying a stale action.
Future<bool> _courseAct(
  BuildContext context,
  Future<void> Function() action, {
  required String done,
}) async {
  final staleText = context.t.flight.courseRequest.invalidState;
  var stale = false;
  final ok = await _act(
    context,
    action,
    done: done,
    errorText: (e) {
      if (e.code != 'INVALID_STATE') return null;
      stale = true;
      return staleText;
    },
  );
  return ok || stale;
}

/// "Yêu cầu sân" block of the Flight details (wireframe S4, T17). Everyone who sees the Flight sees
/// the request state; the Host's buttons come only from `allowedActions`.
class CourseRequestSection extends ConsumerWidget {
  const CourseRequestSection({super.key, required this.flight});

  final FlightDetail flight;

  /// The section for [f], or null when there is nothing to say (no request on a past Flight).
  static Widget? of(FlightDetail f) =>
      f.courseRequest == null && !_courseRequestOpen(f.status)
      ? null
      : CourseRequestSection(flight: f);

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final t = context.t.flight.courseRequest;
    final f = flight;
    final r = f.courseRequest;
    final can = f.allowedActions.toSet();
    final n = ref.read(flightDetailProvider(f.id.value).notifier);
    final canSend = can.contains(FlightAction.sendCourseRequest);
    final canRespond = can.contains(FlightAction.respondCourseProposal);

    final lines = <Widget>[];
    void line(String text, {bool strong = false, bool muted = false}) =>
        lines.add(
          Text(
            text,
            style: muted
                ? AppTypography.body.muted
                : strong
                ? AppTypography.bodyStrong.onSurface
                : AppTypography.body.onSurface,
          ),
        );

    switch (_requestValue(r)) {
      case null when r == null:
        line(t.none, strong: true);
        if (canSend) line(t.noneHint, muted: true);
      case CourseRequestStatusValue.pending:
        line(
          t.wantedTime(
            time: formatTeeTime(r!.requestedTeeTime.value, context.t),
          ),
        );
        line(t.pendingHint, muted: true);
      case CourseRequestStatusValue.confirmed:
        final at = r!.respondedAt;
        line(
          at == null
              ? t.confirmed
              : t.confirmedAt(time: formatDeadline(at.value)),
          strong: true,
        );
        if (r.confirmedVia == CourseRequestBriefConfirmedVia.adminExternal) {
          line(t.viaAdmin, muted: true);
        }
      case CourseRequestStatusValue.rejected:
        // The API does not send a reject reason yet (SE1 adds `rejectReason` later); when it does,
        // show it here under the generic line, like `partnerNote` for a proposal.
        line(t.rejected, strong: true);
        if (canSend) line(t.rejectedHint, muted: true);
      case CourseRequestStatusValue.changeRequested:
        final proposed = r!.proposedTeeTime?.value;
        final requested = r.requestedTeeTime.value;
        if (proposed != null) {
          final sameDay = vietnamDate(proposed) == vietnamDate(requested);
          String show(DateTime d) =>
              sameDay ? formatClock(d) : formatDeadline(d);
          line(
            t.proposed(proposed: show(proposed), requested: show(requested)),
            strong: true,
          );
        }
        final note = r.partnerNote?.trim() ?? '';
        if (note.isNotEmpty) line(t.partnerNote(note: note));
        final at = r.respondedAt;
        if (at != null) {
          line(t.respondedAt(time: formatDeadline(at.value)), muted: true);
        }
        if (f.viewerRole != FlightViewerRole.host) {
          line(t.waitingHost, muted: true);
        }
      case CourseRequestStatusValue.cancelled:
        line(t.cancelled, strong: true);
      case null:
        // Unknown status from a newer API: the tag shows the raw value.
        break;
    }

    final proposed = r?.proposedTeeTime?.value;
    return AppCard(
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        spacing: AppSpacing.sm,
        children: [
          Wrap(
            spacing: AppSpacing.sm,
            runSpacing: AppSpacing.xs,
            crossAxisAlignment: WrapCrossAlignment.center,
            children: [
              _SectionTitle(t.title),
              if (r != null)
                StatusTag(
                  kind: StatusKind.courseRequest,
                  status: r.status.toJson(),
                ),
            ],
          ),
          ...lines,
          if (canRespond && proposed != null) ...[
            const SizedBox(height: AppSpacing.xs),
            AppButton(
              key: const ValueKey('course-request-accept'),
              title: t.acceptProposal,
              icon: Ionicons.checkmarkCircleOutline,
              fullWidth: true,
              // Opening a sheet is not an action to wait for.
              onPressed: () => unawaited(
                showAppSheet<void>(
                  context,
                  title: t.accept.title,
                  builder: (ctx) => _ConfirmSheet(
                    body: t.accept.body(
                      time: formatTeeTime(proposed, context.t),
                    ),
                    confirm: t.accept.confirm,
                    onConfirm: () => _courseAct(
                      ctx,
                      n.acceptCourseProposal,
                      done: t.accept.done,
                    ),
                  ),
                ),
              ),
            ),
            AppButton(
              key: const ValueKey('course-request-decline'),
              title: t.declineProposal,
              variant: ButtonVariant.secondary,
              fullWidth: true,
              onPressed: () => unawaited(
                showAppSheet<void>(
                  context,
                  title: t.decline.title,
                  builder: (ctx) => _ConfirmSheet(
                    body: t.decline.body,
                    confirm: t.decline.confirm,
                    danger: true,
                    onConfirm: () => _courseAct(
                      ctx,
                      n.declineCourseProposal,
                      done: t.decline.done,
                    ),
                  ),
                ),
              ),
            ),
          ],
          if (canSend) ...[
            const SizedBox(height: AppSpacing.xs),
            AppButton(
              key: const ValueKey('course-request-send'),
              title: r == null ? t.send : t.resend,
              icon: Ionicons.paperPlaneOutline,
              fullWidth: true,
              onPressed: () => unawaited(
                showAppSheet<void>(
                  context,
                  title: t.sheet.title(course: f.course.name),
                  builder: (_) => _CourseRequestSheet(flight: f, notifier: n),
                ),
              ),
            ),
          ],
        ],
      ),
    );
  }
}

/// Send sheet: wanted time and players (read-only, the API takes them from the Flight), an
/// optional note and the required phone consent. Closes itself when the request is sent.
class _CourseRequestSheet extends StatefulWidget {
  const _CourseRequestSheet({required this.flight, required this.notifier});

  final FlightDetail flight;
  final FlightDetailNotifier notifier;

  @override
  State<_CourseRequestSheet> createState() => _CourseRequestSheetState();
}

class _CourseRequestSheetState extends State<_CourseRequestSheet> {
  final _note = TextEditingController();
  bool _consent = false;
  bool _consentError = false;
  bool _sending = false;

  int get _noteLength => _note.text.trim().length;

  @override
  void dispose() {
    _note.dispose();
    super.dispose();
  }

  Future<void> _submit() async {
    // Synchronous flag: a second tap before the first answer never sends again.
    if (_sending) return;
    if (_noteLength > flightTextMax) return;
    if (!_consent) {
      setState(() => _consentError = true);
      return;
    }
    _sending = true;
    final done = context.t.flight.courseRequest.sheet.done;
    final closed = await _courseAct(
      context,
      () => widget.notifier.sendCourseRequest(_note.text),
      done: done,
    );
    if (!mounted) return;
    if (closed) {
      Navigator.of(context).pop();
    } else {
      _sending = false;
    }
  }

  @override
  Widget build(BuildContext context) {
    final t = context.t.flight.courseRequest.sheet;
    final f = widget.flight;
    final length = _noteLength;
    final tooLong = length > flightTextMax;
    return Column(
      mainAxisSize: MainAxisSize.min,
      crossAxisAlignment: CrossAxisAlignment.stretch,
      spacing: AppSpacing.md,
      children: [
        _InfoRow(
          label: t.wantedTime,
          value: formatTeeTime(f.teeTime.value, context.t),
        ),
        _InfoRow(
          label: t.players,
          value: t.playersValue(
            capacity: f.capacity,
            accepted: f.acceptedCount,
          ),
        ),
        AppInput(
          label: t.noteLabel,
          placeholder: t.noteHint,
          controller: _note,
          // No hard limit: a pasted long text stays visible and the error says by how much.
          helperText: t.noteCount(count: length, max: flightTextMax),
          errorText: tooLong
              ? t.noteTooLong(count: length, max: flightTextMax)
              : null,
          minLines: 2,
          maxLines: 4,
          keyboardType: TextInputType.multiline,
          textInputAction: TextInputAction.newline,
          textCapitalization: TextCapitalization.sentences,
          onChanged: (_) => setState(() {}),
        ),
        Column(
          crossAxisAlignment: CrossAxisAlignment.stretch,
          spacing: AppSpacing.xs,
          children: [
            AppCheckbox(
              label: t.consent,
              checked: _consent,
              onChanged: (v) => setState(() {
                _consent = v;
                if (v) _consentError = false;
              }),
            ),
            if (_consentError)
              Semantics(
                liveRegion: true,
                child: Row(
                  spacing: AppSpacing.xs,
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    const Padding(
                      padding: EdgeInsets.only(top: 2),
                      child: Icon(
                        Ionicons.alertCircle,
                        size: 16,
                        color: AppColors.danger,
                      ),
                    ),
                    Expanded(
                      child: Text(
                        t.consentRequired,
                        style: AppTypography.caption.copyWith(
                          color: AppColors.danger,
                        ),
                      ),
                    ),
                  ],
                ),
              ),
          ],
        ),
        Row(
          crossAxisAlignment: CrossAxisAlignment.start,
          spacing: AppSpacing.sm,
          children: [
            const ExcludeSemantics(
              child: Icon(
                Ionicons.informationCircleOutline,
                size: 20,
                color: AppColors.textMuted,
              ),
            ),
            Expanded(child: Text(t.info, style: AppTypography.body.muted)),
          ],
        ),
        AppButton(
          key: const ValueKey('course-request-submit'),
          title: t.submit,
          icon: Ionicons.paperPlaneOutline,
          fullWidth: true,
          loadingTitle: t.sending,
          onPressed: _submit,
        ),
      ],
    );
  }
}
