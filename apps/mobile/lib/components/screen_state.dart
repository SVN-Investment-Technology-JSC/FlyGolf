import 'dart:async';

import 'package:ionicons/ionicons.dart';
import 'package:material_ui/material_ui.dart';

import '../i18n/strings.g.dart';
import '../theme/theme.dart';
import 'ui/button.dart';

/// Loading screen: a spinner with text so the user knows what the app is doing.
class LoadingScreen extends StatelessWidget {
  const LoadingScreen({super.key, this.label});

  final String? label;

  @override
  Widget build(BuildContext context) {
    final text = label ?? context.t.common.loading;
    return Scaffold(
      body: SafeArea(
        child: Center(
          child: Semantics(
            label: text,
            liveRegion: true,
            excludeSemantics: true,
            child: Padding(
              padding: const EdgeInsets.all(AppSpacing.xl),
              child: Column(
                mainAxisSize: MainAxisSize.min,
                spacing: AppSpacing.md,
                children: [
                  const CircularProgressIndicator(),
                  Text(
                    text,
                    textAlign: TextAlign.center,
                    style: AppTypography.body.muted,
                  ),
                ],
              ),
            ),
          ),
        ),
      ),
    );
  }
}

/// Full-page error (offline, server error) with a retry button.
class ErrorScreen extends StatelessWidget {
  const ErrorScreen({
    super.key,
    this.title,
    required this.message,
    this.onRetry,
  });

  final String? title;
  final String message;

  /// When set, shows a retry button; if it returns a `Future`, the button locks until it completes.
  final FutureOr<void> Function()? onRetry;

  @override
  Widget build(BuildContext context) {
    final t = context.t;
    return Scaffold(
      body: SafeArea(
        child: Center(
          child: SingleChildScrollView(
            padding: const EdgeInsets.all(AppSpacing.xl),
            child: Column(
              mainAxisSize: MainAxisSize.min,
              spacing: AppSpacing.md,
              children: [
                const ExcludeSemantics(
                  child: Icon(
                    Ionicons.cloudOfflineOutline,
                    size: 48,
                    color: AppColors.textMuted,
                  ),
                ),
                Semantics(
                  header: true,
                  child: Text(
                    title ?? t.screenState.errorTitle,
                    textAlign: TextAlign.center,
                    style: AppTypography.heading.onSurface,
                  ),
                ),
                Semantics(
                  liveRegion: true,
                  child: Padding(
                    padding: const EdgeInsets.only(bottom: AppSpacing.sm),
                    child: Text(
                      message,
                      textAlign: TextAlign.center,
                      style: AppTypography.body.muted,
                    ),
                  ),
                ),
                if (onRetry != null)
                  AppButton(
                    title: t.common.retry,
                    icon: Ionicons.refresh,
                    onPressed: onRetry,
                    loadingTitle: t.common.retrying,
                  ),
              ],
            ),
          ),
        ),
      ),
    );
  }
}

/// Form error, placed right above the submit button or below the related block. Shows nothing when empty.
/// Form error message. When a new error appears, scrolls to it so the keyboard does not cover it
/// (large text, small screen: the area visible above the keyboard only fits the input and the button).
class InlineError extends StatefulWidget {
  const InlineError({super.key, this.message});

  final String? message;

  @override
  State<InlineError> createState() => _InlineErrorState();
}

class _InlineErrorState extends State<InlineError> {
  bool get _shown => widget.message?.isNotEmpty ?? false;

  @override
  void initState() {
    super.initState();
    if (_shown) _reveal();
  }

  @override
  void didUpdateWidget(InlineError old) {
    super.didUpdateWidget(old);
    if (_shown && widget.message != old.message) _reveal();
  }

  void _reveal() {
    WidgetsBinding.instance.addPostFrameCallback((_) {
      if (!mounted) return;
      Scrollable.ensureVisible(
        context,
        duration: const Duration(milliseconds: 200),
        alignmentPolicy: ScrollPositionAlignmentPolicy.keepVisibleAtEnd,
      );
    });
  }

  @override
  Widget build(BuildContext context) {
    final message = widget.message;
    if (message == null || message.isEmpty) return const SizedBox.shrink();
    return Semantics(
      liveRegion: true,
      child: Container(
        padding: const EdgeInsets.all(AppSpacing.md),
        decoration: BoxDecoration(
          color: AppColors.surface,
          borderRadius: BorderRadius.circular(AppRadius.input),
          border: Border.all(color: AppColors.danger),
        ),
        child: Row(
          crossAxisAlignment: CrossAxisAlignment.start,
          spacing: AppSpacing.sm,
          children: [
            const ExcludeSemantics(
              child: Icon(
                Ionicons.alertCircle,
                size: 20,
                color: AppColors.danger,
              ),
            ),
            Expanded(
              child: Text(
                message,
                style: AppTypography.caption.copyWith(color: AppColors.danger),
              ),
            ),
          ],
        ),
      ),
    );
  }
}

/// Empty or error message inside a screen that keeps its header (search box, filters).
/// Scrollable so pull to refresh still works and large text does not overflow.
class StateMessage extends StatelessWidget {
  const StateMessage({
    super.key,
    required this.icon,
    required this.title,
    required this.message,
    this.actionTitle,
    this.actionIcon,
    this.onAction,
    this.actionLoadingTitle,
  });

  final IconData icon;
  final String title;
  final String message;
  final String? actionTitle;
  final IconData? actionIcon;
  final FutureOr<void> Function()? onAction;
  final String? actionLoadingTitle;

  @override
  Widget build(BuildContext context) {
    return ListView(
      physics: const AlwaysScrollableScrollPhysics(),
      padding: const EdgeInsets.all(AppSpacing.xl),
      children: [
        const SizedBox(height: AppSpacing.xl),
        ExcludeSemantics(
          child: Icon(icon, size: 48, color: AppColors.textMuted),
        ),
        const SizedBox(height: AppSpacing.md),
        Semantics(
          header: true,
          child: Text(
            title,
            textAlign: TextAlign.center,
            style: AppTypography.heading.onSurface,
          ),
        ),
        const SizedBox(height: AppSpacing.sm),
        Semantics(
          liveRegion: true,
          child: Text(
            message,
            textAlign: TextAlign.center,
            style: AppTypography.body.muted,
          ),
        ),
        if (actionTitle != null) ...[
          const SizedBox(height: AppSpacing.lg),
          Center(
            child: AppButton(
              title: actionTitle!,
              icon: actionIcon,
              onPressed: onAction,
              loadingTitle: actionLoadingTitle,
            ),
          ),
        ],
      ],
    );
  }
}
