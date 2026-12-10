import 'package:material_ui/material_ui.dart';

import '../../theme/theme.dart';

enum CardTone { normal, warning }

/// Thẻ bo 16. Có `onTap` thì thẻ bấm được (mở chi tiết).
class AppCard extends StatelessWidget {
  const AppCard({
    super.key,
    required this.child,
    this.onTap,
    this.tone = CardTone.normal,
    this.padding = AppSpacing.lg,
    this.semanticsLabel,
  });

  final Widget child;
  final VoidCallback? onTap;

  /// `warning`: thẻ cần chú ý, ví dụ sân đề xuất đổi giờ.
  final CardTone tone;
  final double padding;
  final String? semanticsLabel;

  @override
  Widget build(BuildContext context) {
    final warning = tone == CardTone.warning;
    final shape = RoundedRectangleBorder(
      borderRadius: BorderRadius.circular(AppRadius.card),
      side: BorderSide(
        color: warning ? AppColors.warningSoft : AppColors.border,
      ),
    );
    final body = Padding(padding: EdgeInsets.all(padding), child: child);
    return Material(
      color: warning ? AppColors.warningCard : AppColors.surface,
      shape: shape,
      clipBehavior: Clip.antiAlias,
      child: onTap == null
          ? body
          : Semantics(
              button: true,
              label: semanticsLabel,
              child: InkWell(
                onTap: onTap,
                highlightColor: AppColors.surfaceMuted,
                child: body,
              ),
            ),
    );
  }
}
