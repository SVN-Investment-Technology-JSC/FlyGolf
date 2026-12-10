import Ionicons from '@expo/vector-icons/Ionicons';
import type { ReactNode } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { colors, radius, size, spacing, typography } from '@/theme';

type Props = {
  /** Chữ của ô, đọc cho trình đọc màn hình. */
  label: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
  /** Dòng phụ dưới nhãn, ví dụ "Bắt buộc". */
  description?: string;
  /** Nội dung đặt dưới nhãn, ví dụ liên kết "Xem điều khoản" (nằm ngoài vùng bấm của ô). */
  children?: ReactNode;
  disabled?: boolean;
};

const BOX = 24;

/** Ô chọn có chữ; cả hàng là vùng bấm (cao tối thiểu 44), trạng thái đọc được là "đã chọn". */
export function Checkbox({ label, checked, onChange, description, children, disabled = false }: Props) {
  return (
    <View style={styles.wrap}>
      <Pressable
        onPress={() => onChange(!checked)}
        disabled={disabled}
        accessibilityRole="checkbox"
        accessibilityLabel={label}
        accessibilityHint={description}
        accessibilityState={{ checked, disabled }}
        aria-checked={checked}
        style={({ pressed }) => [styles.row, pressed && styles.pressed, disabled && styles.disabled]}>
        <View style={[styles.box, checked ? styles.boxOn : styles.boxOff]}>
          {checked ? <Ionicons name="checkmark" size={18} color={colors.textOnPrimary} /> : null}
        </View>
        <View style={styles.text}>
          <Text style={styles.label}>{label}</Text>
          {description ? <Text style={styles.description}>{description}</Text> : null}
        </View>
      </Pressable>
      {children ? <View style={styles.extra}>{children}</View> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: spacing.xs },
  row: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.md,
    minHeight: size.hitSlopMin,
    paddingVertical: spacing.sm,
    borderRadius: radius.input,
  },
  pressed: { backgroundColor: colors.surfaceMuted },
  disabled: { opacity: 0.45 },
  box: {
    width: BOX,
    height: BOX,
    borderRadius: 6,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: -1,
  },
  boxOn: { backgroundColor: colors.primary, borderColor: colors.primary },
  boxOff: { backgroundColor: colors.surface, borderColor: colors.textMuted },
  text: { flex: 1, gap: 2 },
  label: { ...typography.body, color: colors.text },
  description: { ...typography.caption, color: colors.textMuted },
  extra: { paddingLeft: BOX + spacing.md },
});
