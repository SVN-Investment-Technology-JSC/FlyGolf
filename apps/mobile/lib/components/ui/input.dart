import 'package:flutter/services.dart';
import 'package:ionicons/ionicons.dart';
import 'package:material_ui/material_ui.dart';

import '../../theme/theme.dart';

/// Labeled input. Errors show as text under the field (not only a border color change).
class AppInput extends StatefulWidget {
  const AppInput({
    super.key,
    required this.label,
    this.controller,
    this.focusNode,
    this.helperText,
    this.errorText,
    this.leftIcon,
    this.prefix,
    this.placeholder,
    this.enabled = true,
    this.keyboardType,
    this.textInputAction,
    this.inputFormatters,
    this.autofillHints,
    this.maxLength,
    this.minLines,
    this.maxLines = 1,
    this.autofocus = false,
    this.onChanged,
    this.onSubmitted,
    this.onBlur,
    this.textCapitalization = TextCapitalization.none,
  });

  final String label;
  final TextEditingController? controller;
  final FocusNode? focusNode;
  final String? helperText;
  final String? errorText;
  final IconData? leftIcon;

  /// Fixed text before the input, for example the country code `+84`.
  final String? prefix;
  final String? placeholder;
  final bool enabled;
  final TextInputType? keyboardType;
  final TextInputAction? textInputAction;
  final List<TextInputFormatter>? inputFormatters;
  final Iterable<String>? autofillHints;
  final int? maxLength;

  /// Multi-line text such as a description: set [maxLines] above 1 (or null to grow).
  final int? minLines;
  final int? maxLines;
  final bool autofocus;
  final ValueChanged<String>? onChanged;
  final ValueChanged<String>? onSubmitted;
  final VoidCallback? onBlur;
  final TextCapitalization textCapitalization;

  @override
  State<AppInput> createState() => _AppInputState();
}

class _AppInputState extends State<AppInput> {
  late final FocusNode _focus = widget.focusNode ?? FocusNode();
  bool _focused = false;

  @override
  void initState() {
    super.initState();
    _focus.addListener(_onFocus);
  }

  void _onFocus() {
    if (_focused && !_focus.hasFocus) widget.onBlur?.call();
    setState(() => _focused = _focus.hasFocus);
  }

  @override
  void dispose() {
    _focus.removeListener(_onFocus);
    if (widget.focusNode == null) _focus.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final hasError = widget.errorText != null && widget.errorText!.isNotEmpty;
    final borderColor = hasError
        ? AppColors.danger
        : _focused
        ? AppColors.primary
        : AppColors.border;

    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      spacing: AppSpacing.xs,
      children: [
        ExcludeSemantics(
          child: Text(
            widget.label,
            style: AppTypography.caption.copyWith(
              fontWeight: AppTypography.bodyStrong.fontWeight,
              color: AppColors.text,
            ),
          ),
        ),
        Container(
          constraints: const BoxConstraints(minHeight: AppSize.inputHeight),
          padding: const EdgeInsets.symmetric(horizontal: AppSpacing.md),
          decoration: BoxDecoration(
            color: !widget.enabled
                ? AppColors.surfaceMuted
                : _focused
                ? AppColors.surface
                : AppColors.surfaceInput,
            borderRadius: BorderRadius.circular(AppRadius.input),
            border: Border.all(color: borderColor, width: _focused ? 1.5 : 1),
          ),
          child: Row(
            spacing: AppSpacing.sm,
            children: [
              if (widget.leftIcon != null)
                Icon(widget.leftIcon, size: 20, color: AppColors.textMuted),
              if (widget.prefix != null)
                ExcludeSemantics(
                  child: Container(
                    padding: const EdgeInsets.only(right: AppSpacing.sm),
                    decoration: const BoxDecoration(
                      border: Border(
                        right: BorderSide(color: AppColors.border),
                      ),
                    ),
                    child: Text(widget.prefix!, style: AppTypography.body),
                  ),
                ),
              Expanded(
                child: Semantics(
                  label: widget.label,
                  hint: hasError ? widget.errorText : widget.helperText,
                  child: TextField(
                    controller: widget.controller,
                    focusNode: _focus,
                    enabled: widget.enabled,
                    autofocus: widget.autofocus,
                    keyboardType: widget.keyboardType,
                    textInputAction: widget.textInputAction,
                    inputFormatters: widget.inputFormatters,
                    autofillHints: widget.autofillHints,
                    maxLength: widget.maxLength,
                    minLines: widget.minLines,
                    maxLines: widget.maxLines,
                    textCapitalization: widget.textCapitalization,
                    onChanged: widget.onChanged,
                    onSubmitted: widget.onSubmitted,
                    style: AppTypography.body.copyWith(color: AppColors.text),
                    cursorColor: AppColors.primary,
                    decoration: InputDecoration(
                      isDense: true,
                      counterText: '',
                      border: InputBorder.none,
                      hintText: widget.placeholder,
                      hintStyle: AppTypography.body.copyWith(
                        color: AppColors.textMuted,
                      ),
                      contentPadding: const EdgeInsets.symmetric(
                        vertical: AppSpacing.sm,
                      ),
                    ),
                  ),
                ),
              ),
            ],
          ),
        ),
        if (hasError)
          Semantics(
            liveRegion: true,
            child: Row(
              spacing: AppSpacing.xs,
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                const Padding(
                  padding: EdgeInsets.only(top: 2),
                  child: Icon(
                    Ionicons.alertCircle,
                    size: 16,
                    color: AppColors.danger,
                  ),
                ),
                Expanded(
                  child: Text(
                    widget.errorText!,
                    style: AppTypography.caption.copyWith(
                      color: AppColors.danger,
                    ),
                  ),
                ),
              ],
            ),
          )
        else if (widget.helperText != null)
          Text(widget.helperText!, style: AppTypography.caption.muted),
      ],
    );
  }
}
