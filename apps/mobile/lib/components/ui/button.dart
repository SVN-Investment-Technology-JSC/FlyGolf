import 'dart:async';

import 'package:material_ui/material_ui.dart';

import '../../i18n/strings.g.dart';
import '../../theme/theme.dart';

enum ButtonVariant { primary, secondary, ghost, danger }

enum ButtonSize { md, sm }

class _Palette {
  const _Palette(this.bg, this.bgPressed, this.fg, this.border);
  final Color bg;
  final Color bgPressed;
  final Color fg;
  final Color border;
}

const _palette = {
  ButtonVariant.primary: _Palette(
    AppColors.primary,
    AppColors.primaryPressed,
    AppColors.textOnPrimary,
    AppColors.primary,
  ),
  ButtonVariant.secondary: _Palette(
    AppColors.surface,
    AppColors.primarySoft,
    AppColors.primary,
    AppColors.primary,
  ),
  ButtonVariant.ghost: _Palette(
    Color(0x00000000),
    AppColors.surfaceMuted,
    AppColors.primary,
    Color(0x00000000),
  ),
  ButtonVariant.danger: _Palette(
    AppColors.surface,
    AppColors.surfaceMuted,
    AppColors.danger,
    AppColors.danger,
  ),
};

/// Button. If `onPressed` returns a `Future`, the button locks and shows `loadingTitle` until it completes
/// (prevents repeated taps, DoD).
class AppButton extends StatefulWidget {
  const AppButton({
    super.key,
    required this.title,
    this.onPressed,
    this.variant = ButtonVariant.primary,
    this.size = ButtonSize.md,
    this.loading = false,
    this.loadingTitle,
    this.disabled = false,
    this.icon,
    this.fullWidth = false,
    this.semanticsHint,
  });

  final String title;
  final FutureOr<void> Function()? onPressed;
  final ButtonVariant variant;
  final ButtonSize size;
  final bool loading;
  final String? loadingTitle;
  final bool disabled;
  final IconData? icon;
  final bool fullWidth;
  final String? semanticsHint;

  @override
  State<AppButton> createState() => _AppButtonState();
}

class _AppButtonState extends State<AppButton> {
  bool _pending = false;
  bool _pressed = false;

  bool get _busy => widget.loading || _pending;
  bool get _inactive => widget.disabled || _busy;

  Future<void> _handle() async {
    // Synchronous flag: blocks a second tap before the next repaint.
    if (_inactive || widget.onPressed == null) return;
    final result = widget.onPressed!();
    if (result is Future<void>) {
      setState(() => _pending = true);
      try {
        await result;
      } finally {
        if (mounted) setState(() => _pending = false);
      }
    }
  }

  @override
  Widget build(BuildContext context) {
    final p = _palette[widget.variant]!;
    final height = widget.size == ButtonSize.md ? AppSize.buttonHeight : 40.0;
    final busyTitle = widget.loadingTitle ?? context.t.common.processing;
    final label = _busy ? busyTitle : widget.title;

    // A minimum height, not a fixed one: with very large text the label wraps and the button grows.
    final content = ConstrainedBox(
      // Minus the 1.5 border on both sides, so the outer height stays [height].
      constraints: BoxConstraints(minHeight: height - 3),
      child: Row(
        mainAxisSize: widget.fullWidth ? MainAxisSize.max : MainAxisSize.min,
        mainAxisAlignment: MainAxisAlignment.center,
        children: [
          if (_busy)
            SizedBox.square(
              dimension: 20,
              child: CircularProgressIndicator(strokeWidth: 2, color: p.fg),
            )
          else if (widget.icon != null)
            Icon(widget.icon, size: 20, color: p.fg),
          if (_busy || widget.icon != null)
            const SizedBox(width: AppSpacing.sm),
          Flexible(
            child: Padding(
              padding: const EdgeInsets.symmetric(vertical: AppSpacing.xs),
              child: Text(
                label,
                maxLines: 3,
                overflow: TextOverflow.ellipsis,
                textAlign: TextAlign.center,
                style: AppTypography.button.copyWith(color: p.fg),
              ),
            ),
          ),
        ],
      ),
    );

    return Semantics(
      button: true,
      enabled: !_inactive,
      label: label,
      hint: widget.semanticsHint,
      excludeSemantics: true,
      child: Opacity(
        opacity: widget.disabled && !_busy ? 0.45 : 1,
        child: GestureDetector(
          behavior: HitTestBehavior.opaque,
          onTapDown: _inactive ? null : (_) => setState(() => _pressed = true),
          onTapCancel: () => setState(() => _pressed = false),
          onTapUp: (_) => setState(() => _pressed = false),
          onTap: _inactive ? null : _handle,
          // Small button is 40 high: enlarge the tap target to the 44 minimum.
          child: Padding(
            padding: EdgeInsets.symmetric(
              vertical: ((AppSize.hitSlopMin - height) / 2).clamp(0, 8),
            ),
            child: AnimatedContainer(
              duration: const Duration(milliseconds: 80),
              padding: EdgeInsets.symmetric(
                horizontal: widget.size == ButtonSize.md
                    ? AppSpacing.xl
                    : AppSpacing.lg,
              ),
              decoration: BoxDecoration(
                color: _pressed && !_inactive ? p.bgPressed : p.bg,
                borderRadius: BorderRadius.circular(AppRadius.button),
                border: Border.all(color: p.border, width: 1.5),
              ),
              child: content,
            ),
          ),
        ),
      ),
    );
  }
}

/// Frame for the main button at the bottom of the screen, within thumb reach; reserves the bottom safe area.
class BottomBar extends StatelessWidget {
  const BottomBar({super.key, required this.children});

  final List<Widget> children;

  @override
  Widget build(BuildContext context) {
    final bottom = MediaQuery.paddingOf(context).bottom;
    return DecoratedBox(
      decoration: const BoxDecoration(
        color: AppColors.surface,
        border: Border(top: BorderSide(color: AppColors.border, width: 0.5)),
      ),
      child: Padding(
        padding: EdgeInsets.fromLTRB(
          AppSpacing.lg,
          AppSpacing.md,
          AppSpacing.lg,
          bottom > AppSpacing.md ? bottom : AppSpacing.md,
        ),
        child: Column(
          mainAxisSize: MainAxisSize.min,
          crossAxisAlignment: CrossAxisAlignment.stretch,
          spacing: AppSpacing.sm,
          children: children,
        ),
      ),
    );
  }
}
