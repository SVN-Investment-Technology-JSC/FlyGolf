import Ionicons from '@expo/vector-icons/Ionicons';
import { useRef, useState, type ComponentProps, type ReactNode } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTranslation } from 'react-i18next';

import { colors, radius, size, spacing, typography } from '@/theme';

type IconName = ComponentProps<typeof Ionicons>['name'];

export type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'danger';
export type ButtonSize = 'md' | 'sm';

type Props = {
  title: string;
  /** Trả về Promise thì nút tự khoá và hiện `loadingTitle` cho tới khi Promise xong. */
  onPress?: () => void | Promise<unknown>;
  variant?: ButtonVariant;
  size?: ButtonSize;
  /** Đang gửi yêu cầu: tắt bấm để chống bấm lặp và hiện `loadingTitle`. */
  loading?: boolean;
  loadingTitle?: string;
  disabled?: boolean;
  icon?: IconName;
  fullWidth?: boolean;
  accessibilityHint?: string;
};

const VARIANT = {
  primary: { bg: colors.primary, bgPressed: colors.primaryPressed, fg: colors.textOnPrimary, border: colors.primary },
  secondary: { bg: colors.surface, bgPressed: colors.primarySoft, fg: colors.primary, border: colors.primary },
  ghost: { bg: 'transparent', bgPressed: colors.surfaceMuted, fg: colors.primary, border: 'transparent' },
  danger: { bg: colors.surface, bgPressed: colors.surfaceMuted, fg: colors.danger, border: colors.danger },
} as const;

const HEIGHT: Record<ButtonSize, number> = { md: size.buttonHeight, sm: 40 };

export function Button({
  title,
  onPress,
  variant = 'primary',
  size: sizeName = 'md',
  loading = false,
  loadingTitle,
  disabled = false,
  icon,
  fullWidth = false,
  accessibilityHint,
}: Props) {
  const v = VARIANT[variant];
  const { t } = useTranslation();
  const busyTitle = loadingTitle ?? t('common.processing');
  // Khoá đồng bộ: chặn lượt bấm thứ hai trước khi state kịp render lại.
  const lock = useRef(false);
  const [pending, setPending] = useState(false);
  const busy = loading || pending;
  const inactive = disabled || busy;

  const handlePress = () => {
    if (inactive || lock.current || !onPress) return;
    const result = onPress();
    if (result instanceof Promise) {
      lock.current = true;
      setPending(true);
      result.finally(() => {
        lock.current = false;
        setPending(false);
      });
    }
  };
  const height = HEIGHT[sizeName];
  // Nút sm cao 40: nới vùng chạm cho đủ tối thiểu 44.
  const slop = Math.max(0, Math.ceil((size.hitSlopMin - height) / 2));

  return (
    <Pressable
      onPress={handlePress}
      disabled={inactive}
      hitSlop={slop}
      accessibilityRole="button"
      accessibilityLabel={busy ? busyTitle : title}
      accessibilityHint={accessibilityHint}
      accessibilityState={{ disabled: inactive, busy }}
      style={({ pressed }) => [
        styles.base,
        {
          height,
          backgroundColor: pressed && !inactive ? v.bgPressed : v.bg,
          borderColor: v.border,
          paddingHorizontal: sizeName === 'md' ? spacing.xl : spacing.lg,
        },
        fullWidth && styles.fullWidth,
        disabled && !busy && styles.disabled,
      ]}>
      {busy ? (
        <ActivityIndicator size="small" color={v.fg} />
      ) : icon ? (
        <Ionicons name={icon} size={20} color={v.fg} />
      ) : null}
      <Text style={[styles.label, { color: v.fg }]} numberOfLines={1}>
        {busy ? busyTitle : title}
      </Text>
    </Pressable>
  );
}

/** Khung nút chính ở đáy màn, trong tầm ngón cái; tự chừa vùng an toàn phía dưới. */
export function BottomBar({ children }: { children: ReactNode }) {
  const insets = useSafeAreaInsets();
  return (
    <View style={[styles.bottomBar, { paddingBottom: Math.max(insets.bottom, spacing.md) }]}>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  base: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
    borderRadius: radius.button,
    borderWidth: 1.5,
    alignSelf: 'flex-start',
  },
  fullWidth: { alignSelf: 'stretch' },
  disabled: { opacity: 0.45 },
  label: { ...typography.button },
  bottomBar: {
    backgroundColor: colors.surface,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.border,
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.md,
    gap: spacing.sm,
  },
});
