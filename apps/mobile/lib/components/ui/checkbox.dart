import 'package:ionicons/ionicons.dart';
import 'package:material_ui/material_ui.dart';

import '../../theme/theme.dart';

const _box = 24.0;

/// Ô chọn có chữ; cả hàng là vùng bấm (cao tối thiểu 44), trình đọc màn hình đọc được trạng thái.
class AppCheckbox extends StatelessWidget {
  const AppCheckbox({
    super.key,
    required this.label,
    required this.checked,
    required this.onChanged,
    this.description,
    this.extra,
    this.disabled = false,
  });

  final String label;
  final bool checked;
  final ValueChanged<bool> onChanged;

  /// Dòng phụ dưới nhãn, ví dụ "Bắt buộc".
  final String? description;

  /// Nội dung dưới nhãn, ví dụ liên kết "Xem điều khoản" (nằm ngoài vùng bấm của ô).
  final Widget? extra;
  final bool disabled;

  @override
  Widget build(BuildContext context) {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      spacing: AppSpacing.xs,
      children: [
        Semantics(
          checked: checked,
          enabled: !disabled,
          label: label,
          hint: description,
          excludeSemantics: true,
          child: Opacity(
            opacity: disabled ? 0.45 : 1,
            child: InkWell(
              onTap: disabled ? null : () => onChanged(!checked),
              borderRadius: BorderRadius.circular(AppRadius.input),
              highlightColor: AppColors.surfaceMuted,
              child: ConstrainedBox(
                constraints: const BoxConstraints(
                  minHeight: AppSize.hitSlopMin,
                ),
                child: Padding(
                  padding: const EdgeInsets.symmetric(vertical: AppSpacing.sm),
                  child: Row(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    spacing: AppSpacing.md,
                    children: [
                      Container(
                        width: _box,
                        height: _box,
                        decoration: BoxDecoration(
                          color: checked
                              ? AppColors.primary
                              : AppColors.surface,
                          borderRadius: BorderRadius.circular(6),
                          border: Border.all(
                            width: 2,
                            color: checked
                                ? AppColors.primary
                                : AppColors.textMuted,
                          ),
                        ),
                        child: checked
                            ? const Icon(
                                Ionicons.checkmark,
                                size: 18,
                                color: AppColors.textOnPrimary,
                              )
                            : null,
                      ),
                      Expanded(
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          spacing: 2,
                          children: [
                            Text(label, style: AppTypography.body.onSurface),
                            if (description != null)
                              Text(
                                description!,
                                style: AppTypography.caption.muted,
                              ),
                          ],
                        ),
                      ),
                    ],
                  ),
                ),
              ),
            ),
          ),
        ),
        if (extra != null)
          Padding(
            padding: const EdgeInsets.only(left: _box + AppSpacing.md),
            child: extra,
          ),
      ],
    );
  }
}
