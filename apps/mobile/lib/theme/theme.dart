import 'package:flutter/services.dart';
import 'package:material_ui/material_ui.dart';

import 'tokens.g.dart';

export 'tokens.g.dart';

/// Theme duy nhất của app: chỉ chế độ sáng (BRD v4 mục 2), font Inter, màu và cỡ chữ từ
/// `packages/tokens`. Màn hình lấy màu qua `AppColors`, không viết mã màu trực tiếp.
ThemeData buildTheme() {
  const scheme = ColorScheme.light(
    primary: AppColors.primary,
    onPrimary: AppColors.textOnPrimary,
    primaryContainer: AppColors.primarySoft,
    onPrimaryContainer: AppColors.primary,
    secondary: AppColors.primary,
    onSecondary: AppColors.textOnPrimary,
    surface: AppColors.surface,
    onSurface: AppColors.text,
    onSurfaceVariant: AppColors.textMuted,
    surfaceContainerHighest: AppColors.surfaceMuted,
    outline: AppColors.border,
    outlineVariant: AppColors.border,
    error: AppColors.danger,
    onError: AppColors.textOnPrimary,
  );

  return ThemeData(
    useMaterial3: true,
    brightness: Brightness.light,
    colorScheme: scheme,
    fontFamily: fontFamily,
    scaffoldBackgroundColor: AppColors.surface,
    splashFactory: NoSplash.splashFactory,
    textTheme: const TextTheme(
      headlineSmall: AppTypography.title,
      titleMedium: AppTypography.heading,
      bodyLarge: AppTypography.body,
      bodyMedium: AppTypography.body,
      bodySmall: AppTypography.caption,
      labelLarge: AppTypography.button,
      labelSmall: AppTypography.tag,
    ).apply(bodyColor: AppColors.text, displayColor: AppColors.text),
    appBarTheme: const AppBarTheme(
      backgroundColor: AppColors.surface,
      foregroundColor: AppColors.text,
      elevation: 0,
      scrolledUnderElevation: 0,
      centerTitle: true,
      titleTextStyle: AppTypography.heading,
      systemOverlayStyle: SystemUiOverlayStyle.dark,
    ),
    dividerTheme: const DividerThemeData(color: AppColors.border, space: 1),
    progressIndicatorTheme: const ProgressIndicatorThemeData(
      color: AppColors.primary,
    ),
  );
}

/// Màu chữ của các kiểu chữ trong tokens (tokens chỉ có cỡ, độ đậm).
extension AppTextStyle on TextStyle {
  TextStyle get muted => copyWith(color: AppColors.textMuted);
  TextStyle get onSurface => copyWith(color: AppColors.text);
}
