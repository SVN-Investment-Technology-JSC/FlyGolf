import 'package:ionicons/ionicons.dart';
import 'package:material_ui/material_ui.dart';

import '../theme/theme.dart';

/// Bottom sheet in the app style: rounded top, title, content above the keyboard.
/// [builder] gets the sheet's own context; pop it with a value to return one.
Future<T?> showAppSheet<T>(
  BuildContext context, {
  required String title,
  required WidgetBuilder builder,
  bool scrollable = false,
}) => showModalBottomSheet<T>(
  context: context,
  useRootNavigator: true,
  isScrollControlled: true,
  showDragHandle: true,
  backgroundColor: AppColors.surface,
  shape: const RoundedRectangleBorder(
    borderRadius: BorderRadius.vertical(top: Radius.circular(AppRadius.hero)),
  ),
  builder: (ctx) {
    final content = Padding(
      padding: EdgeInsets.only(bottom: MediaQuery.viewInsetsOf(ctx).bottom),
      child: SafeArea(
        top: false,
        child: Padding(
          padding: const EdgeInsets.fromLTRB(
            AppSpacing.lg,
            0,
            AppSpacing.lg,
            AppSpacing.lg,
          ),
          child: Column(
            mainAxisSize: MainAxisSize.min,
            crossAxisAlignment: CrossAxisAlignment.stretch,
            spacing: AppSpacing.md,
            children: [
              Semantics(
                header: true,
                child: Text(title, style: AppTypography.heading.onSurface),
              ),
              if (scrollable) Flexible(child: builder(ctx)) else builder(ctx),
            ],
          ),
        ),
      ),
    );
    return scrollable
        ? ConstrainedBox(
            constraints: BoxConstraints(
              maxHeight: MediaQuery.sizeOf(ctx).height * 0.85,
            ),
            child: content,
          )
        // Scrolls when very large text and the keyboard leave too little room; anchored at the
        // bottom so the field and the submit button stay above the keyboard.
        : SingleChildScrollView(reverse: true, child: content);
  },
);

/// One choice row in a sheet, with a check mark on the current choice.
class SheetOption extends StatelessWidget {
  const SheetOption({
    super.key,
    required this.label,
    required this.onTap,
    this.selected = false,
    this.icon,
  });

  final String label;
  final VoidCallback onTap;
  final bool selected;
  final IconData? icon;

  @override
  Widget build(BuildContext context) => Semantics(
    button: true,
    selected: selected,
    label: label,
    excludeSemantics: true,
    child: InkWell(
      onTap: onTap,
      borderRadius: BorderRadius.circular(AppRadius.input),
      child: ConstrainedBox(
        constraints: const BoxConstraints(minHeight: AppSize.buttonHeight),
        child: Row(
          spacing: AppSpacing.md,
          children: [
            if (icon != null) Icon(icon, size: 20, color: AppColors.textMuted),
            Expanded(
              child: Text(
                label,
                style:
                    (selected ? AppTypography.bodyStrong : AppTypography.body)
                        .copyWith(
                          color: selected ? AppColors.primary : AppColors.text,
                        ),
              ),
            ),
            if (selected)
              const Icon(
                Ionicons.checkmark,
                size: 20,
                color: AppColors.primary,
              ),
          ],
        ),
      ),
    ),
  );
}
