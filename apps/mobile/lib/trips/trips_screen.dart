import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import 'package:ionicons/ionicons.dart';
import 'package:material_ui/material_ui.dart';

import '../api/api_error.dart';
import '../api/generated/fly_golf_api.dart';
import '../app/router.dart';
import '../app/screens/tabs/placeholders.dart';
import '../components/list_parts.dart';
import '../components/screen_state.dart';
import '../components/ui/ui.dart';
import '../flights/flight_card.dart';
import '../i18n/strings.g.dart';
import '../theme/theme.dart';
import '../util/format.dart';
import 'trips.dart';

/// "My trips" tab (T18.S1, wireframe S6): Upcoming, Played, Cancelled, with the trips that need
/// this user on top. Until the API serves `GET /me/trips` the tab shows its placeholder.
class MyTripsScreen extends ConsumerStatefulWidget {
  const MyTripsScreen({super.key});

  @override
  ConsumerState<MyTripsScreen> createState() => _MyTripsScreenState();
}

class _MyTripsScreenState extends ConsumerState<MyTripsScreen> {
  var _tab = ListMyTripsTabValue.upcoming;

  @override
  Widget build(BuildContext context) {
    final t = context.t;
    final state = ref.watch(tripsProvider(_tab));
    if (tripsUnavailable(state.error)) return const TripsScreen();
    return Scaffold(
      backgroundColor: AppColors.surfaceMuted,
      body: SafeArea(
        bottom: false,
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            Padding(
              padding: const EdgeInsets.fromLTRB(
                AppSpacing.lg,
                AppSpacing.lg,
                AppSpacing.lg,
                AppSpacing.md,
              ),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.stretch,
                spacing: AppSpacing.md,
                children: [
                  Semantics(
                    header: true,
                    child: Text(
                      t.trips.title,
                      style: AppTypography.title.onSurface,
                    ),
                  ),
                  AppSegmented<ListMyTripsTabValue>(
                    semanticsLabel: t.trips.tabsLabel,
                    options: [
                      for (final v in ListMyTripsTabValue.values)
                        SegmentOption(v, t['trips.tab.${v.value}'] as String),
                    ],
                    value: _tab,
                    onChanged: (v) {
                      setState(() => _tab = v);
                      // Back on a tab: show it fresh (a Flight may have moved between tabs).
                      final s = ref.read(tripsProvider(v));
                      if (!s.loading) {
                        ref.read(tripsProvider(v).notifier).refresh();
                      }
                    },
                  ),
                ],
              ),
            ),
            Expanded(child: _body(context, state)),
          ],
        ),
      ),
    );
  }

  Widget _body(BuildContext context, TripsState state) {
    final t = context.t;
    final notifier = ref.read(tripsProvider(_tab).notifier);
    if (state.items.isEmpty) {
      if (state.loading) return const ListSkeleton();
      if (state.error != null) {
        return StateMessage(
          icon: Ionicons.cloudOfflineOutline,
          title: t.screenState.errorTitle,
          message: messageFor(state.error!),
          actionTitle: t.common.retry,
          actionIcon: Ionicons.refresh,
          onAction: notifier.refresh,
        );
      }
      final key = _tab.value;
      return RefreshIndicator(
        onRefresh: notifier.refresh,
        child: StateMessage(
          icon: Ionicons.calendarOutline,
          title: t['trips.empty.${key}Title'] as String,
          message: t['trips.empty.$key'] as String,
          actionTitle: _tab == ListMyTripsTabValue.upcoming
              ? t.trips.empty.find
              : null,
          actionIcon: Ionicons.searchOutline,
          onAction: _tab == ListMyTripsTabValue.upcoming
              ? () => context.go(Routes.flights)
              : null,
        ),
      );
    }
    final split = splitTrips(state.items);
    final rows = <Widget>[
      if (split.needsAction.isNotEmpty) ...[
        _SectionTitle(t.trips.needsYou),
        for (final trip in split.needsAction) TripCard(trip: trip),
        if (split.others.isNotEmpty) _SectionTitle(t.trips.others),
      ],
      for (final trip in split.others) TripCard(trip: trip),
      if (state.loadMoreError != null)
        LoadMoreError(text: t.trips.loadMoreError, onRetry: notifier.loadMore)
      else if (state.loadingMore)
        const Padding(
          padding: EdgeInsets.all(AppSpacing.lg),
          child: Center(child: CircularProgressIndicator()),
        ),
    ];
    return RefreshIndicator(
      onRefresh: notifier.refresh,
      child: NotificationListener<ScrollNotification>(
        onNotification: (n) {
          if (n.metrics.extentAfter < 600) notifier.loadMore();
          return false;
        },
        child: ListView.separated(
          padding: const EdgeInsets.fromLTRB(
            AppSpacing.lg,
            0,
            AppSpacing.lg,
            AppSpacing.xl,
          ),
          itemCount: rows.length,
          separatorBuilder: (_, _) => const SizedBox(height: AppSpacing.md),
          itemBuilder: (_, i) => rows[i],
        ),
      ),
    );
  }
}

class _SectionTitle extends StatelessWidget {
  const _SectionTitle(this.text);

  final String text;

  @override
  Widget build(BuildContext context) => Padding(
    padding: const EdgeInsets.only(top: AppSpacing.sm),
    child: Semantics(
      header: true,
      child: Text(text, style: AppTypography.heading.onSurface),
    ),
  );
}

String _status(MemberStatus s) => switch (s) {
  MemberStatusKnown(:final value) => value.value,
  MemberStatusUnknown(:final rawValue) => rawValue,
};

/// What to say about this user on the card: role or outcome, by tab (wireframe S6).
List<String> tripNotes(Trip trip, Translations t) {
  final f = trip.flight;
  final me = _status(trip.myMemberStatus);
  final host = trip.myRole == TripMyRole.host;
  final cancelled = f.status == FlightStatus.cancelled;
  final played =
      f.teeTime.value.isBefore(DateTime.now()) ||
      f.status == FlightStatus.completed;
  final notes = <String>[];
  if (cancelled) {
    notes.add(t.trips.flightCancelled);
    final reason = f.cancelReason?.trim() ?? '';
    if (reason.isNotEmpty) notes.add(t.trips.reason(reason: reason));
  } else if (me == 'withdrawn') {
    notes.add(t.trips.withdrawn);
  } else if (me == 'declined') {
    notes.add(t.trips.declined);
  } else if (me == 'requested' && played) {
    notes.add(t.trips.expired);
  } else if (played) {
    if (me == 'attended') notes.add(t.trips.youAttended);
    if (me == 'no_show') notes.add(t.trips.youNoShow);
    final by = f.attendanceRecordedBy;
    final at = f.attendanceRecordedAt;
    if (by != null && at != null) {
      notes.add(
        t.trips.recordedBy(
          name: by.displayName,
          time: formatDeadline(at.value),
        ),
      );
    } else if (host) {
      notes.add(t.trips.notRecorded);
    }
  } else {
    notes.add(
      host
          ? t.trips.role.host
          : me == 'requested'
          ? t.trips.role.requested
          : t.trips.role.member,
    );
  }
  return notes;
}

String? _action(Trip trip, Translations t) => switch (trip.needsAction) {
  TripNeedsActionKnown(:final value) =>
    t['trips.action.${value.value}'] as String,
  _ => null,
};

/// One trip: time, status tags, course, people, this user's role or outcome, and what it waits
/// for. Opens the Flight, or the attendance screen when that is what it waits for.
class TripCard extends StatelessWidget {
  const TripCard({super.key, required this.trip});

  final Trip trip;

  @override
  Widget build(BuildContext context) {
    final t = context.t;
    final f = trip.flight;
    final action = _action(trip, t);
    final record = trip.needsAction == TripNeedsAction.recordAttendance;
    return MergeSemantics(
      child: AppCard(
        key: ValueKey('trip-${f.id.value}'),
        onTap: () => context.go(
          record
              ? '${Routes.tripFlight(f.id.value)}/attendance'
              : Routes.tripFlight(f.id.value),
        ),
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
            _Line(
              icon: Ionicons.flagOutline,
              text: '${f.course.name} · ${f.course.area.name}',
              strong: true,
            ),
            _Line(
              icon: Ionicons.peopleOutline,
              text:
                  '${t.trips.people(accepted: f.acceptedCount, capacity: f.capacity)}'
                  ' · ${t.flights.card.host(name: f.host.displayName)}',
            ),
            for (final note in tripNotes(trip, t))
              _Line(icon: Ionicons.personOutline, text: note, muted: true),
            if (action != null)
              Container(
                padding: const EdgeInsets.symmetric(
                  horizontal: AppSpacing.md,
                  vertical: AppSpacing.sm,
                ),
                decoration: BoxDecoration(
                  color: AppColors.warningSoft,
                  borderRadius: BorderRadius.circular(AppRadius.tag),
                ),
                child: Row(
                  spacing: AppSpacing.sm,
                  children: [
                    const ExcludeSemantics(
                      child: Icon(
                        Ionicons.alertCircleOutline,
                        size: 18,
                        color: AppColors.warningText,
                      ),
                    ),
                    Expanded(
                      child: Text(
                        action,
                        style: AppTypography.bodyStrong.copyWith(
                          color: AppColors.warningText,
                        ),
                      ),
                    ),
                  ],
                ),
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
    this.strong = false,
    this.muted = false,
  });

  final IconData icon;
  final String text;
  final bool strong;
  final bool muted;

  @override
  Widget build(BuildContext context) {
    final base = strong ? AppTypography.bodyStrong : AppTypography.body;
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
          child: Text(
            text,
            style: base.copyWith(
              color: muted ? AppColors.textMuted : AppColors.text,
            ),
          ),
        ),
      ],
    );
  }
}
