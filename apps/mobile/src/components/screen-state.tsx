import Ionicons from '@expo/vector-icons/Ionicons';
import { useTranslation } from 'react-i18next';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Button } from '@/components/ui';
import { colors, radius, spacing, typography } from '@/theme';

/** Màn đang tải: vòng xoay kèm chữ để người dùng biết app đang làm gì. */
export function LoadingScreen({ label: labelProp }: { label?: string }) {
  const { t } = useTranslation();
  const label = labelProp ?? t('common.loading');
  return (
    <SafeAreaView style={styles.screen}>
      <View style={styles.center} accessibilityRole="progressbar" accessibilityLabel={label} accessibilityLiveRegion="polite">
        <ActivityIndicator size="large" color={colors.primary} />
        <Text style={styles.body}>{label}</Text>
      </View>
    </SafeAreaView>
  );
}

type ErrorProps = {
  title?: string;
  message: string;
  /** Có thì hiện nút "Thử lại"; trả Promise thì nút tự khoá tới khi xong. */
  onRetry?: () => void | Promise<unknown>;
};

/** Màn lỗi cả trang (mất mạng, server lỗi) có nút thử lại. */
export function ErrorScreen({ title: titleProp, message, onRetry }: ErrorProps) {
  const { t } = useTranslation();
  const title = titleProp ?? t('screenState.errorTitle');
  return (
    <SafeAreaView style={styles.screen}>
      <View style={styles.center}>
        <Ionicons name="cloud-offline-outline" size={48} color={colors.textMuted} accessible={false} />
        <Text style={styles.title} accessibilityRole="header">
          {title}
        </Text>
        <Text style={[styles.body, styles.message]} accessibilityLiveRegion="polite">
          {message}
        </Text>
        {onRetry ? (
          // Button mặc định alignSelf flex-start; bọc View để nút nằm giữa như chữ phía trên.
          <View>
            <Button title={t('common.retry')} icon="refresh" onPress={onRetry} loadingTitle={t('common.retrying')} />
          </View>
        ) : null}
      </View>
    </SafeAreaView>
  );
}

/** Lỗi trong form, đặt ngay trên nút gửi hoặc dưới khối liên quan. Không có nội dung thì không hiện gì. */
export function InlineError({ message }: { message?: string | null }) {
  if (!message) return null;
  return (
    <View style={styles.inline} accessibilityRole="alert" accessibilityLiveRegion="assertive">
      <Ionicons name="alert-circle" size={20} color={colors.danger} accessible={false} />
      <Text style={styles.inlineText}>{message}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.surface },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: spacing.md, padding: spacing.xl },
  title: { ...typography.heading, color: colors.text, textAlign: 'center' },
  body: { ...typography.body, color: colors.textMuted, textAlign: 'center' },
  message: { marginBottom: spacing.sm },
  inline: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.sm,
    padding: spacing.md,
    borderRadius: radius.input,
    borderWidth: 1,
    borderColor: colors.danger,
    backgroundColor: colors.surface,
  },
  inlineText: { ...typography.caption, color: colors.danger, flex: 1 },
});
