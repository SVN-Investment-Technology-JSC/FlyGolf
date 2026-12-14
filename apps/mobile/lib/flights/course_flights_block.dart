import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import 'package:ionicons/ionicons.dart';
import 'package:material_ui/material_ui.dart';

import '../app/router.dart';
import '../components/ui/ui.dart';
import '../i18n/strings.g.dart';
import '../theme/theme.dart';
import 'flight_card.dart';
import 'flights.dart';

/// "Flights recruiting at this course" on the course screen: up to three compact cards and
/// "See all", which opens the Flight tab filtered by this course. A failure here only shows a
/// line; the rest of the course screen keeps working.
class CourseFlightsBlock extends ConsumerWidget {
  const CourseFlightsBlock({super.key, required this.course});

  final CourseRef course;

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final t = context.t;
    final flights = ref.watch(courseFlightsProvider(course.id));
    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      spacing: AppSpacing.md,
      children: [
        Row(
          children: [
            Expanded(
              child: Semantics(
                header: true,
                child: Text(
                  t.flights.atCourse.title,
                  style: AppTypography.heading.onSurface,
                ),
              ),
            ),
            if ((flights.value?.total ?? 0) > courseFlightsLimit)
              AppButton(
                title: t.flights.atCourse.seeAll(count: flights.value!.total),
                variant: ButtonVariant.ghost,
                size: ButtonSize.sm,
                onPressed: () {
                  ref
                      .read(flightSearchProvider.notifier)
                      .setFilter(FlightFilter(course: course));
                  context.go(Routes.flights);
                },
              ),
          ],
        ),
        switch (flights) {
          AsyncData(:final value) when value.items.isEmpty => Text(
            t.flights.atCourse.empty,
            style: AppTypography.body.muted,
          ),
          AsyncData(:final value) => Column(
            crossAxisAlignment: CrossAxisAlignment.stretch,
            spacing: AppSpacing.md,
            children: [
              for (final f in value.items)
                FlightCard(
                  key: ValueKey(f.id.value),
                  flight: f,
                  compact: true,
                  onTap: () =>
                      context.go(Routes.flightAtCourse(course.id, f.id.value)),
                ),
            ],
          ),
          AsyncError() => Row(
            spacing: AppSpacing.sm,
            children: [
              Expanded(
                child: Text(
                  t.flights.atCourse.error,
                  style: AppTypography.body.muted,
                ),
              ),
              AppButton(
                title: t.common.retry,
                icon: Ionicons.refresh,
                variant: ButtonVariant.ghost,
                size: ButtonSize.sm,
                onPressed: () =>
                    ref.invalidate(courseFlightsProvider(course.id)),
              ),
            ],
          ),
          _ => const Padding(
            padding: EdgeInsets.all(AppSpacing.md),
            child: Center(child: CircularProgressIndicator()),
          ),
        },
      ],
    );
  }
}
