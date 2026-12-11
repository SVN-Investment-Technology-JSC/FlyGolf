import 'package:material_ui/material_ui.dart';

import '../theme/theme.dart';

/// Temporary frame for each tab, replaced by the real screen in the matching task.
class PlaceholderScreen extends StatelessWidget {
  const PlaceholderScreen({
    super.key,
    required this.title,
    required this.task,
    required this.items,
    this.children = const [],
    this.appBar,
  });

  final String title;
  final String task;
  final List<String> items;
  final List<Widget> children;

  /// Set when the screen is pushed on top of a tab (it then needs a back button).
  final PreferredSizeWidget? appBar;

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      backgroundColor: AppColors.surfaceMuted,
      appBar: appBar,
      body: SafeArea(
        bottom: false,
        child: ListView(
          padding: const EdgeInsets.all(AppSpacing.lg),
          children: [
            Semantics(
              header: true,
              child: Text(title, style: AppTypography.title.onSurface),
            ),
            const SizedBox(height: AppSpacing.md),
            Container(
              padding: const EdgeInsets.all(AppSpacing.lg),
              decoration: BoxDecoration(
                color: AppColors.surface,
                borderRadius: BorderRadius.circular(AppRadius.card),
                border: Border.all(color: AppColors.border),
              ),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                spacing: AppSpacing.sm,
                children: [
                  Text(
                    task,
                    style: AppTypography.tag.copyWith(color: AppColors.primary),
                  ),
                  for (final item in items)
                    Text('• $item', style: AppTypography.body.onSurface),
                ],
              ),
            ),
            for (final c in children) ...[
              const SizedBox(height: AppSpacing.md),
              c,
            ],
          ],
        ),
      ),
    );
  }
}
