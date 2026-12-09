import { router } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { StyleSheet, Text, View } from 'react-native';

import { PlaceholderScreen } from '@/components/placeholder-screen';
import { Avatar, Button, Card, Segmented } from '@/components/ui';
import { isLanguage, LANGUAGES } from '@/i18n/i18n';
import { setLanguage } from '@/i18n/language';
import { fullAssetUrl } from '@/lib/api';
import { useSession } from '@/lib/auth/session';
import { colors, spacing, typography } from '@/theme';

export default function ProfileScreen() {
  const { me, signOut } = useSession();
  const { t, i18n } = useTranslation();
  const profile = me?.profile;
  const facts = [
    profile?.region ? t('profile.area', { area: profile.region }) : null,
    profile?.handicap != null ? t('profile.handicap', { value: profile.handicap }) : null,
  ].filter(Boolean);
  const current = isLanguage(i18n.language) ? i18n.language : 'vi';
  // Tên ngôn ngữ viết bằng chính ngôn ngữ đó, không dịch.
  const languageOptions = LANGUAGES.map((value) => ({ value, label: t(`language.${value}`) }));

  return (
    <PlaceholderScreen
      title={t('profile.title')}
      task="T18"
      items={t('profile.todo', { returnObjects: true })}>
      {me ? (
        <Card>
          <View style={styles.identity}>
            <Avatar name={me.displayName} image={fullAssetUrl(me.avatarUrl)} size={56} />
            <View style={styles.text}>
              <Text style={styles.name}>{me.displayName}</Text>
              {facts.map((f) => (
                <Text key={f} style={styles.fact}>
                  {f}
                </Text>
              ))}
            </View>
          </View>
        </Card>
      ) : null}

      <View style={styles.language}>
        <Text style={styles.section} accessibilityRole="header">
          {t('language.label')}
        </Text>
        <Segmented
          options={languageOptions}
          value={current}
          onChange={(v) => void setLanguage(v)}
          accessibilityLabel={t('language.label')}
        />
      </View>

      <Button
        title={t('common.signOut')}
        variant="danger"
        icon="log-out-outline"
        fullWidth
        onPress={signOut}
        loadingTitle={t('common.signingOut')}
      />

      {/* Màn mẫu bộ component (T03), chỉ có ở bản dev. */}
      {__DEV__ ? (
        <Button
          title={t('profile.devKit')}
          variant="secondary"
          icon="color-palette-outline"
          fullWidth
          onPress={() => router.push('/ui-kit')}
        />
      ) : null}
    </PlaceholderScreen>
  );
}

const styles = StyleSheet.create({
  identity: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  text: { flex: 1, gap: 2 },
  name: { ...typography.heading, color: colors.text },
  fact: { ...typography.caption, color: colors.textMuted },
  language: { gap: spacing.sm },
  section: { ...typography.heading, color: colors.text },
});
