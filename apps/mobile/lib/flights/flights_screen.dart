import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import 'package:ionicons/ionicons.dart';
import 'package:material_ui/material_ui.dart';

import '../api/api_error.dart';
import '../app/router.dart';
import '../components/list_parts.dart';
import '../components/screen_state.dart';
import '../components/ui/ui.dart';
import '../i18n/strings.g.dart';
import '../theme/theme.dart';
import 'flight_card.dart';
import 'flight_filter_bar.dart';
import 'flights.dart';

/// Flight tab (wireframe S3): recruiting Flights by tee time, with date, course and open-slot filters.
class FlightsScreen extends ConsumerWidget {
  const FlightsScreen({super.key});

  /// Start loading the next page when this close to the end of the list.
  static const _loadMoreExtent = 600.0;

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final t = context.t;
    final state = ref.watch(flightSearchProvider);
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
              // Wraps under the title when the text is very large.
              child: Wrap(
                alignment: WrapAlignment.spaceBetween,
                crossAxisAlignment: WrapCrossAlignment.center,
                spacing: AppSpacing.md,
                runSpacing: AppSpacing.sm,
                children: [
                  Semantics(
                    header: true,
                    child: Text(
                      t.flights.title,
                      style: AppTypography.title.onSurface,
                    ),
                  ),
                  AppButton(
                    title: t.flights.create,
                    icon: Ionicons.addCircleOutline,
                    size: ButtonSize.sm,
                    onPressed: () => context.go(Routes.createFlight),
                  ),
                ],
              ),
            ),
            FlightFilterBar(
              filter: state.filter,
              onChanged: (f) =>
                  ref.read(flightSearchProvider.notifier).setFilter(f),
            ),
            const SizedBox(height: AppSpacing.md),
            Expanded(child: _body(context, ref, state)),
          ],
        ),
      ),
    );
  }

  Widget _body(BuildContext context, WidgetRef ref, FlightSearchState state) {
    final t = context.t;
    final notifier = ref.read(flightSearchProvider.notifier);
    if (state.loading && state.items.isEmpty) return const ListSkeleton();
    if (state.error != null) {
      return RefreshIndicator(
        onRefresh: notifier.refresh,
        child: StateMessage(
          icon: Ionicons.cloudOfflineOutline,
          title: t.screenState.errorTitle,
          message: messageFor(state.error),
          actionTitle: t.common.retry,
          actionIcon: Ionicons.refresh,
          actionLoadingTitle: t.common.retrying,
          onAction: notifier.refresh,
        ),
      );
    }
    if (state.items.isEmpty) {
      final filtered = !state.filter.isDefault;
      return RefreshIndicator(
        onRefresh: notifier.refresh,
        child: StateMessage(
          icon: Ionicons.golfOutline,
          title: t.flights.emptyTitle,
          message: filtered ? t.flights.emptyFiltered : t.flights.emptyAll,
          actionTitle: filtered ? t.flights.clearFilters : t.flights.create,
          actionIcon: filtered ? Ionicons.closeCircleOutline : Ionicons.add,
          onAction: filtered
              ? () => notifier.setFilter(const FlightFilter())
              : () => context.go(Routes.createFlight),
        ),
      );
    }
    final footer = state.loadingMore
        ? const Padding(
            padding: EdgeInsets.all(AppSpacing.lg),
            child: Center(child: CircularProgressIndicator()),
          )
        : state.loadMoreError != null
        ? LoadMoreError(
            text: t.flights.loadMoreError,
            onRetry: notifier.loadMore,
          )
        : null;
    return RefreshIndicator(
      onRefresh: notifier.refresh,
      child: NotificationListener<ScrollNotification>(
        onNotification: (n) {
          if (n.metrics.axis == Axis.vertical &&
              n.metrics.extentAfter < _loadMoreExtent) {
            notifier.loadMore();
          }
          return false;
        },
        child: ListView.separated(
          physics: const AlwaysScrollableScrollPhysics(),
          padding: const EdgeInsets.fromLTRB(
            AppSpacing.lg,
            0,
            AppSpacing.lg,
            AppSpacing.xl,
          ),
          itemCount: state.items.length + (footer == null ? 0 : 1),
          separatorBuilder: (_, _) => const SizedBox(height: AppSpacing.md),
          itemBuilder: (context, i) {
            if (i == state.items.length) return footer!;
            final f = state.items[i];
            return FlightCard(
              key: ValueKey(f.id.value),
              flight: f,
              onTap: () => context.go(Routes.flight(f.id.value)),
            );
          },
        ),
      ),
    );
  }
}
