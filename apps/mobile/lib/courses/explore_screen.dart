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
import 'course_card.dart';
import 'courses.dart';

/// Explore tab (wireframe S1): search by name, filter by area, published courses sorted by name.
class ExploreScreen extends ConsumerStatefulWidget {
  const ExploreScreen({super.key});

  @override
  ConsumerState<ExploreScreen> createState() => _ExploreScreenState();
}

class _ExploreScreenState extends ConsumerState<ExploreScreen> {
  final _search = TextEditingController();

  /// Start loading the next page when this close to the end of the list.
  static const _loadMoreExtent = 600.0;

  @override
  void dispose() {
    _search.dispose();
    super.dispose();
  }

  void _clearSearch() {
    _search.clear();
    ref.read(courseSearchProvider.notifier).clearQuery();
    setState(() {});
  }

  void _showAll() {
    _search.clear();
    final n = ref.read(courseSearchProvider.notifier);
    n.clearQuery();
    n.setArea(null);
    setState(() {});
  }

  bool _onScroll(ScrollNotification n) {
    if (n.metrics.axis == Axis.vertical &&
        n.metrics.extentAfter < _loadMoreExtent) {
      ref.read(courseSearchProvider.notifier).loadMore();
    }
    return false;
  }

  @override
  Widget build(BuildContext context) {
    final t = context.t;
    final state = ref.watch(courseSearchProvider);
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
                      t.explore.title,
                      style: AppTypography.title.onSurface,
                    ),
                  ),
                  _SearchField(
                    controller: _search,
                    onChanged: (v) {
                      ref.read(courseSearchProvider.notifier).setQuery(v);
                      setState(() {});
                    },
                    onClear: _clearSearch,
                  ),
                ],
              ),
            ),
            _AreaChips(
              selected: state.areaId,
              onSelected: (id) =>
                  ref.read(courseSearchProvider.notifier).setArea(id),
            ),
            const SizedBox(height: AppSpacing.md),
            Expanded(child: _body(context, state)),
          ],
        ),
      ),
    );
  }

  Widget _body(BuildContext context, CourseSearchState state) {
    final t = context.t;
    final notifier = ref.read(courseSearchProvider.notifier);
    if (state.loading && state.items.isEmpty) return const ListSkeleton();
    if (state.error != null) {
      return RefreshIndicator(
        onRefresh: notifier.refresh,
        child: StateMessage(
          icon: Ionicons.cloudOfflineOutline,
          title: t.explore.loadError,
          message: messageFor(state.error),
          actionTitle: t.common.retry,
          actionIcon: Ionicons.refresh,
          actionLoadingTitle: t.common.retrying,
          onAction: notifier.refresh,
        ),
      );
    }
    if (state.items.isEmpty) {
      return RefreshIndicator(
        onRefresh: notifier.refresh,
        child: StateMessage(
          icon: Ionicons.searchOutline,
          title: t.explore.emptyTitle,
          message: _emptyMessage(context, state),
          actionTitle: state.filtered ? t.explore.showAllAreas : null,
          onAction: _showAll,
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
            text: t.explore.loadMoreError,
            onRetry: notifier.loadMore,
          )
        : null;
    return RefreshIndicator(
      onRefresh: notifier.refresh,
      child: NotificationListener<ScrollNotification>(
        onNotification: _onScroll,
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
            final c = state.items[i];
            return CourseCard(
              key: ValueKey(c.id.value),
              course: c,
              onTap: () => context.go(Routes.course(c.id.value)),
            );
          },
        ),
      ),
    );
  }

  String _emptyMessage(BuildContext context, CourseSearchState state) {
    final t = context.t;
    final areaName = _areaName(state.areaId);
    final q = state.query;
    if (q.isNotEmpty && areaName != null) {
      return t.explore.emptyQueryArea(query: q, area: areaName);
    }
    if (q.isNotEmpty) return t.explore.emptyQuery(query: q);
    if (areaName != null) return t.explore.emptyArea(area: areaName);
    return t.explore.emptyAll;
  }

  String? _areaName(String? id) {
    if (id == null) return null;
    final areas = ref.read(areasProvider).value ?? const [];
    for (final a in areas) {
      if (a.id.value == id) return a.name;
    }
    return null;
  }
}

class _SearchField extends StatelessWidget {
  const _SearchField({
    required this.controller,
    required this.onChanged,
    required this.onClear,
  });

  final TextEditingController controller;
  final ValueChanged<String> onChanged;
  final VoidCallback onClear;

  @override
  Widget build(BuildContext context) {
    final t = context.t;
    return Container(
      constraints: const BoxConstraints(minHeight: AppSize.inputHeight),
      padding: const EdgeInsets.only(left: AppSpacing.md),
      decoration: BoxDecoration(
        color: AppColors.surface,
        borderRadius: BorderRadius.circular(AppRadius.input),
        border: Border.all(color: AppColors.border),
      ),
      child: Row(
        spacing: AppSpacing.sm,
        children: [
          const Icon(
            Ionicons.searchOutline,
            size: 20,
            color: AppColors.textMuted,
          ),
          Expanded(
            child: Semantics(
              label: t.explore.searchLabel,
              child: TextField(
                controller: controller,
                onChanged: onChanged,
                textInputAction: TextInputAction.search,
                style: AppTypography.body.onSurface,
                cursorColor: AppColors.primary,
                decoration: InputDecoration(
                  isDense: true,
                  border: InputBorder.none,
                  hintText: t.explore.searchPlaceholder,
                  hintStyle: AppTypography.body.muted,
                  contentPadding: const EdgeInsets.symmetric(
                    vertical: AppSpacing.md,
                  ),
                ),
              ),
            ),
          ),
          if (controller.text.isNotEmpty)
            IconButton(
              tooltip: t.explore.clearSearch,
              onPressed: onClear,
              icon: const Icon(
                Ionicons.closeCircle,
                size: 20,
                color: AppColors.textMuted,
              ),
            ),
        ],
      ),
    );
  }
}

/// "All" plus the areas that have published courses. If areas fail to load, only "All" shows:
/// the list still works, the filter is just missing.
class _AreaChips extends ConsumerWidget {
  const _AreaChips({required this.selected, required this.onSelected});

  final String? selected;
  final ValueChanged<String?> onSelected;

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final t = context.t;
    final areas = ref.watch(areasProvider).value ?? const [];
    return Semantics(
      container: true,
      label: t.explore.areaFilter,
      child: SingleChildScrollView(
        scrollDirection: Axis.horizontal,
        padding: const EdgeInsets.symmetric(horizontal: AppSpacing.lg),
        child: Row(
          spacing: AppSpacing.sm,
          children: [
            AppChip(
              label: t.explore.allAreas,
              selected: selected == null,
              onTap: () => onSelected(null),
            ),
            for (final a in areas)
              AppChip(
                label: a.name,
                selected: selected == a.id.value,
                onTap: () => onSelected(a.id.value),
              ),
          ],
        ),
      ),
    );
  }
}
