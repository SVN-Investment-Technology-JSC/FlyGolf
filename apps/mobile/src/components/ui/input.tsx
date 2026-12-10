import Ionicons from '@expo/vector-icons/Ionicons';
import { useState, type ComponentProps } from 'react';
import { StyleSheet, Text, TextInput, View, type TextInputProps } from 'react-native';

import { colors, radius, size, spacing, typography } from '@/theme';

type IconName = ComponentProps<typeof Ionicons>['name'];

type Props = Omit<TextInputProps, 'style' | 'placeholderTextColor'> & {
  label: string;
  helperText?: string;
  /** Lỗi bằng tiếng Việt, hiện dưới ô (không chỉ đổi màu viền). */
  errorText?: string;
  leftIcon?: IconName;
  /** Chữ cố định đứng trước ô nhập, ví dụ mã nước `+84`. */
  prefix?: string;
};

export function Input({ label, helperText, errorText, leftIcon, prefix, onFocus, onBlur, editable = true, ...rest }: Props) {
  const [focused, setFocused] = useState(false);
  const hasError = Boolean(errorText);
  const borderColor = hasError ? colors.danger : focused ? colors.primary : colors.border;

  return (
    <View style={styles.wrap}>
      <Text style={styles.label}>{label}</Text>
      <View style={[styles.field, { borderColor }, focused && styles.fieldFocused, !editable && styles.fieldDisabled]}>
        {leftIcon ? <Ionicons name={leftIcon} size={20} color={colors.textMuted} /> : null}
        {prefix ? (
          <Text style={styles.prefix} accessible={false}>
            {prefix}
          </Text>
        ) : null}
        <TextInput
          {...rest}
          editable={editable}
          accessibilityLabel={label}
          accessibilityHint={errorText ?? helperText}
          placeholderTextColor={colors.textMuted}
          onFocus={(e) => {
            setFocused(true);
            onFocus?.(e);
          }}
          onBlur={(e) => {
            setFocused(false);
            onBlur?.(e);
          }}
          style={styles.input}
        />
      </View>
      {hasError ? (
        <View style={styles.messageRow} accessibilityLiveRegion="polite">
          <Ionicons name="alert-circle" size={16} color={colors.danger} />
          <Text style={[styles.message, styles.error]}>{errorText}</Text>
        </View>
      ) : helperText ? (
        <Text style={styles.message}>{helperText}</Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: spacing.xs },
  label: { ...typography.caption, fontFamily: typography.bodyStrong.fontFamily, color: colors.text },
  field: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    minHeight: size.inputHeight,
    borderWidth: 1,
    borderRadius: radius.input,
    backgroundColor: colors.surfaceInput,
    paddingHorizontal: spacing.md,
  },
  fieldFocused: { borderWidth: 1.5, backgroundColor: colors.surface },
  fieldDisabled: { backgroundColor: colors.surfaceMuted },
  input: {
    ...typography.body,
    flex: 1,
    color: colors.text,
    paddingVertical: spacing.sm,
  },
  prefix: { ...typography.body, color: colors.text, paddingRight: spacing.sm, borderRightWidth: 1, borderRightColor: colors.border },
  messageRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs },
  message: { ...typography.caption, color: colors.textMuted },
  error: { color: colors.danger, flexShrink: 1 },
});
