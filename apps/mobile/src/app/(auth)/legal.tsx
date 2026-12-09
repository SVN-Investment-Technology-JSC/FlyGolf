import { Stack, useLocalSearchParams } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { ScrollView, StyleSheet, Text, View } from 'react-native';

import { isLegalDocKey, TERMS_VERSION, type LegalSection } from '@/lib/legal';
import { colors, spacing, typography } from '@/theme';

/** Văn bản điều khoản hoặc chính sách riêng tư (bản tạm, xem lib/legal.ts). */
export default function LegalScreen() {
  const { doc } = useLocalSearchParams<{ doc: string }>();
  const { t } = useTranslation();
  const key = isLegalDocKey(doc) ? doc : 'terms';
  const title = t(`legal.${key}.title`);
  const sections = t(`legal.${key}.sections`, { returnObjects: true, version: TERMS_VERSION }) as LegalSection[];

  return (
    <ScrollView style={styles.screen} contentContainerStyle={styles.content}>
      <Stack.Screen options={{ headerTitle: title }} />
      <Text style={styles.version}>{t('legal.version', { version: TERMS_VERSION })}</Text>
      {sections.map((s) => (
        <View key={s.heading} style={styles.section}>
          <Text style={styles.heading} accessibilityRole="header">
            {s.heading}
          </Text>
          <Text style={styles.body}>{s.body}</Text>
        </View>
      ))}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.surface },
  content: { padding: spacing.lg, gap: spacing.lg },
  version: { ...typography.caption, color: colors.textMuted },
  section: { gap: spacing.xs },
  heading: { ...typography.heading, color: colors.text },
  body: { ...typography.body, color: colors.text },
});
