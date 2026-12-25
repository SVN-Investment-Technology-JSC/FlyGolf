import 'package:material_ui/material_ui.dart';

import '../../theme/theme.dart';

/// Pill-shaped choice button, for example to pick an area.
class AppChip extends StatelessWidget {
  const AppChip({
    super.key,
    required this.label,
    this.selected = false,
    this.onTap,
    this.disabled = false,
    this.wrap = false,
  });

  final String label;
  final bool selected;
  final VoidCallback? onTap;
  final bool disabled;

  /// Lets a long label wrap onto more lines instead of being cut (for example report reasons at
  /// large text sizes); the chip then has rounded corners instead of pill ends.
  final bool wrap;

  @override
  Widget build(BuildContext context) {
    final side = BorderSide(
      color: selected ? AppColors.primary : AppColors.border,
    );
    return Semantics(
      button: true,
      selected: selected,
      enabled: !disabled,
      label: label,
      excludeSemantics: true,
      child: Opacity(
        opacity: disabled ? 0.45 : 1,
        child: Material(
          color: selected ? AppColors.primarySoft : AppColors.surface,
          shape: wrap
              ? RoundedRectangleBorder(
                  borderRadius: BorderRadius.circular(AppRadius.input),
                  side: side,
                )
              : StadiumBorder(side: side),
          clipBehavior: Clip.antiAlias,
          child: InkWell(
            onTap: disabled ? null : onTap,
            highlightColor: selected ? null : AppColors.surfaceMuted,
            child: Container(
              // A minimum height so a very large label grows the chip instead of being cut.
              constraints: const BoxConstraints(minHeight: 40),
              padding: const EdgeInsets.symmetric(
                horizontal: AppSpacing.lg,
                vertical: AppSpacing.xs,
              ),
              // Size to the label: the Container `alignment` makes the chip fill the whole row in a Wrap.
              child: Align(
                widthFactor: 1,
                heightFactor: 1,
                child: Text(
                  label,
                  maxLines: wrap ? null : 1,
                  overflow: wrap ? null : TextOverflow.ellipsis,
                  style: AppTypography.caption.copyWith(
                    fontWeight: AppTypography.bodyStrong.fontWeight,
                    color: selected ? AppColors.primary : AppColors.text,
                  ),
                ),
              ),
            ),
          ),
        ),
      ),
    );
  }
}
