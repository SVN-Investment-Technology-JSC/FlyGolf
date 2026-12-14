import 'package:ionicons/ionicons.dart';
import 'package:material_ui/material_ui.dart';

import '../i18n/strings.g.dart';
import '../theme/theme.dart';
import 'ui/ui.dart';

/// Grey card frames while the first page of a list loads; search and filters above stay usable.
class ListSkeleton extends StatelessWidget {
  const ListSkeleton({super.key});

  @override
  Widget build(BuildContext context) {
    final t = context.t;
    Widget bar(double width, double height) => Container(
      width: width,
      height: height,
      decoration: BoxDecoration(
        color: AppColors.surfaceMuted,
        borderRadius: BorderRadius.circular(AppRadius.tag),
      ),
    );
    return Semantics(
      label: t.common.loading,
      liveRegion: true,
      excludeSemantics: true,
      child: ListView.separated(
        physics: const NeverScrollableScrollPhysics(),
        padding: const EdgeInsets.symmetric(horizontal: AppSpacing.lg),
        itemCount: 3,
        separatorBuilder: (_, _) => const SizedBox(height: AppSpacing.md),
        itemBuilder: (_, _) => AppCard(
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            spacing: AppSpacing.sm,
            children: [bar(200, 22), bar(120, 16), bar(160, 24), bar(220, 16)],
          ),
        ),
      ),
    );
  }
}

/// Retry row at the end of a list when a later page failed; the loaded items stay.
class LoadMoreError extends StatelessWidget {
  const LoadMoreError({super.key, required this.text, required this.onRetry});

  final String text;
  final VoidCallback onRetry;

  @override
  Widget build(BuildContext context) {
    return Semantics(
      button: true,
      liveRegion: true,
      child: InkWell(
        onTap: onRetry,
        borderRadius: BorderRadius.circular(AppRadius.card),
        child: Padding(
          padding: const EdgeInsets.all(AppSpacing.lg),
          child: Row(
            mainAxisAlignment: MainAxisAlignment.center,
            spacing: AppSpacing.sm,
            children: [
              const Icon(Ionicons.refresh, size: 18, color: AppColors.danger),
              Flexible(
                child: Text(
                  text,
                  textAlign: TextAlign.center,
                  style: AppTypography.body.copyWith(color: AppColors.danger),
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }
}
