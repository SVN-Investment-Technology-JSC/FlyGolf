import type { ReactNode } from 'react';
import { Pressable, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';

import { colors, radius, spacing } from '@/theme';

type Props = {
  children: ReactNode;
  /** Có `onPress` thì thẻ bấm được (mở chi tiết). */
  onPress?: () => void;
  /** `warning`: thẻ cần chú ý, ví dụ sân đề xuất đổi giờ. */
  tone?: 'default' | 'warning';
  padding?: number;
  style?: StyleProp<ViewStyle>;
  accessibilityLabel?: string;
};

const TONE = {
  default: { bg: colors.surface, border: colors.border },
  warning: { bg: colors.warningCard, border: colors.warningSoft },
} as const;

export function Card({ children, onPress, tone = 'default', padding = spacing.lg, style, accessibilityLabel }: Props) {
  const t = TONE[tone];
  const base = [styles.card, { backgroundColor: t.bg, borderColor: t.border, padding }];

  if (!onPress) {
    return <View style={[base, style]}>{children}</View>;
  }

  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      style={({ pressed }) => [base, pressed && styles.pressed, style]}>
      {children}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: radius.card,
    borderWidth: 1,
    gap: spacing.sm,
  },
  pressed: { backgroundColor: colors.surfaceMuted },
});
