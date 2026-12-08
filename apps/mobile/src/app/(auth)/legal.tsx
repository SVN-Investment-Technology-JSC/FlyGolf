import { Stack, useLocalSearchParams } from 'expo-router';
import { ScrollView, StyleSheet, Text, View } from 'react-native';

import { isLegalDocKey, LEGAL_DOCS, TERMS_VERSION } from '@/lib/legal';
import { colors, spacing, typography } from '@/theme';

/** Văn bản điều khoản hoặc chính sách riêng tư (bản tạm, xem lib/legal.ts). */
export default function LegalScreen() {
  const { doc } = useLocalSearchParams<{ doc: string }>();
  const content = LEGAL_DOCS[isLegalDocKey(doc) ? doc : 'terms'];

  return (
    <ScrollView style={styles.screen} contentContainerStyle={styles.content}>
      <Stack.Screen options={{ headerTitle: content.title }} />
      <Text style={styles.version}>Phiên bản {TERMS_VERSION}</Text>
      {content.sections.map((s) => (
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
