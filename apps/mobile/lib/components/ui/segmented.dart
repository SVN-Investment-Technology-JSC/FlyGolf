import 'package:material_ui/material_ui.dart';

import '../../theme/theme.dart';

class SegmentOption<T> {
  const SegmentOption(this.value, this.label);
  final T value;
  final String label;
}

/// Bar to pick one of a few options, for example Vietnamese / English.
class AppSegmented<T> extends StatelessWidget {
  const AppSegmented({
    super.key,
    required this.options,
    required this.value,
    required this.onChanged,
    this.semanticsLabel,
  });

  final List<SegmentOption<T>> options;
  final T value;
  final ValueChanged<T> onChanged;
  final String? semanticsLabel;

  @override
  Widget build(BuildContext context) {
    return Semantics(
      label: semanticsLabel,
      container: true,
      child: Container(
        padding: const EdgeInsets.all(AppSpacing.xs),
        decoration: BoxDecoration(
          color: AppColors.surfaceMuted,
          borderRadius: BorderRadius.circular(AppRadius.segment),
        ),
        // Same height for every option when a large label wraps.
        child: IntrinsicHeight(
          child: Row(
            spacing: AppSpacing.xs,
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              for (final opt in options)
                Expanded(child: _item(opt, opt.value == value)),
            ],
          ),
        ),
      ),
    );
  }

  Widget _item(SegmentOption<T> opt, bool selected) {
    return Semantics(
      button: true,
      selected: selected,
      label: opt.label,
      excludeSemantics: true,
      child: GestureDetector(
        behavior: HitTestBehavior.opaque,
        onTap: () => onChanged(opt.value),
        child: Container(
          constraints: const BoxConstraints(minHeight: AppSize.hitSlopMin),
          padding: const EdgeInsets.symmetric(
            horizontal: AppSpacing.sm,
            vertical: AppSpacing.xs,
          ),
          alignment: Alignment.center,
          decoration: selected
              ? BoxDecoration(
                  color: AppColors.surface,
                  borderRadius: BorderRadius.circular(AppRadius.segmentItem),
                  border: Border.all(color: AppColors.border),
                )
              : null,
          child: Text(
            opt.label,
            maxLines: 3,
            overflow: TextOverflow.ellipsis,
            textAlign: TextAlign.center,
            style: AppTypography.caption.copyWith(
              fontWeight: AppTypography.bodyStrong.fontWeight,
              color: selected ? AppColors.text : AppColors.textMuted,
            ),
          ),
        ),
      ),
    );
  }
}
