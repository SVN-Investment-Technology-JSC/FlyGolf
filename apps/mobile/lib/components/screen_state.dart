import 'dart:async';

import 'package:ionicons/ionicons.dart';
import 'package:material_ui/material_ui.dart';

import '../i18n/strings.g.dart';
import '../theme/theme.dart';
import 'ui/button.dart';

/// Màn đang tải: vòng xoay kèm chữ để người dùng biết app đang làm gì.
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

/// Màn lỗi cả trang (mất mạng, server lỗi) có nút thử lại.
class ErrorScreen extends StatelessWidget {
  const ErrorScreen({
    super.key,
    this.title,
    required this.message,
    this.onRetry,
  });

  final String? title;
  final String message;

  /// Có thì hiện nút "Thử lại"; trả `Future` thì nút tự khoá tới khi xong.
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

/// Lỗi trong form, đặt ngay trên nút gửi hoặc dưới khối liên quan. Không có nội dung thì không hiện gì.
class InlineError extends StatelessWidget {
  const InlineError({super.key, this.message});

  final String? message;

  @override
  Widget build(BuildContext context) {
    if (message == null || message!.isEmpty) return const SizedBox.shrink();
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
                message!,
                style: AppTypography.caption.copyWith(color: AppColors.danger),
              ),
            ),
          ],
        ),
      ),
    );
  }
}
