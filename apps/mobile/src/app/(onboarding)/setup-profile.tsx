import type { Area } from '@flygolf/api-client';
import * as ImagePicker from 'expo-image-picker';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ErrorScreen, InlineError, LoadingScreen } from '@/components/screen-state';
import { Avatar, BottomBar, Button, Chip, Input } from '@/components/ui';
import { ApiError, fieldMessage, fullAssetUrl, messageFor, profileApi, type PickedImage } from '@/lib/api';
import type { FieldErrorItem } from '@/lib/api/errors';
import { useSession } from '@/lib/auth/session';
import { parseHandicap, type HandicapError } from '@/lib/handicap';
import { colors, spacing, typography } from '@/theme';

const MAX_AVATAR_BYTES = 2 * 1024 * 1024; // khớp giới hạn của POST /me/avatar
const AVATAR_TYPES = ['image/jpeg', 'image/png', 'image/webp'];

/**
 * S5: hồ sơ lần đầu của golfer (FR-02): ảnh, khu vực, handicap tự khai. Tên đã có từ bước tạo tài khoản.
 * Hiện khi `GET /me` trả `profile: null`; lưu xong thì `profile` có giá trị và Router chuyển sang 5 tab.
 */
export default function OnboardingProfileScreen() {
  const { me, refreshMe, signOut } = useSession();
  const [areas, setAreas] = useState<Area[] | null>(null);
  const [loadError, setLoadError] = useState<unknown>(null);

  const [areaId, setAreaId] = useState<string | null>(null);
  const [handicapText, setHandicapText] = useState('');
  const [image, setImage] = useState<PickedImage | null>(null);
  const [uploadedUri, setUploadedUri] = useState<string | null>(null);

  const { t } = useTranslation();
  // Lưu mã hoặc lỗi gốc, dịch lúc render: đổi ngôn ngữ thì câu đổi theo.
  const [handicapIssue, setHandicapIssue] = useState<HandicapError | FieldErrorItem | null>(null);
  const [avatarIssue, setAvatarIssue] = useState<'MAX_SIZE' | 'INVALID_TYPE' | { error: unknown } | null>(null);
  const [error, setError] = useState<unknown>(null);

  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let alive = true;
    profileApi.listAreas(true).then(
      (r) => alive && setAreas(r.items),
      (e) => alive && setLoadError(e),
    );
    return () => {
      alive = false;
    };
  }, [attempt]);

  const retryAreas = useCallback(() => {
    setLoadError(null);
    setAttempt((n) => n + 1);
  }, []);

  const byCity = useMemo(() => {
    const groups = new Map<string, Area[]>();
    for (const a of areas ?? []) groups.set(a.city, [...(groups.get(a.city) ?? []), a]);
    return [...groups.entries()];
  }, [areas]);

  if (loadError) {
    return <ErrorScreen message={messageFor(loadError)} onRetry={retryAreas} />;
  }
  if (!areas || !me) return <LoadingScreen label={t('onboarding.profile.loadingAreas')} />;

  const handicap = parseHandicap(handicapText);
  const handicapError =
    handicapIssue == null
      ? undefined
      : typeof handicapIssue === 'string'
        ? t(`validation.handicap.${handicapIssue}`)
        : fieldMessage(handicapIssue);
  const avatarError =
    avatarIssue == null
      ? null
      : typeof avatarIssue === 'string'
        ? t(`validation.avatar.${avatarIssue}`)
        : messageFor(avatarIssue.error);

  async function pickImage() {
    setAvatarIssue(null);
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.7,
    });
    if (result.canceled) return;
    const asset = result.assets[0];
    if (asset.fileSize && asset.fileSize > MAX_AVATAR_BYTES) {
      setAvatarIssue('MAX_SIZE');
      return;
    }
    if (asset.mimeType && !AVATAR_TYPES.includes(asset.mimeType)) {
      setAvatarIssue('INVALID_TYPE');
      return;
    }
    setImage({ uri: asset.uri, mimeType: asset.mimeType, fileName: asset.fileName });
  }

  async function finish() {
    if (!handicap.ok) {
      setHandicapIssue(handicap.error);
      return;
    }
    setError(null);
    setAvatarIssue(null);

    // Tải ảnh trước; lỗi ảnh không làm mất khu vực và handicap đã chọn.
    if (image && uploadedUri !== image.uri) {
      try {
        await profileApi.uploadAvatar(image);
        setUploadedUri(image.uri);
      } catch (e) {
        // Lỗi trường `file` (MAX_SIZE, INVALID_TYPE) được messageFor dịch theo `errors.field.file.*`.
        setAvatarIssue({ error: e });
        return;
      }
    }

    try {
      await profileApi.update({ areaId, handicap: handicap.value });
      await refreshMe();
      // `profile` đã có: Router chuyển sang 5 tab.
    } catch (e) {
      const handicapField = e instanceof ApiError ? e.fieldError('handicap') : undefined;
      if (handicapField) setHandicapIssue(handicapField);
      else setError(e);
    }
  }

  const avatarSource = image?.uri ?? fullAssetUrl(me.avatarUrl);

  return (
    <SafeAreaView style={styles.screen} edges={['top']}>
      <KeyboardAvoidingView style={styles.screen} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
          <Text style={styles.title} accessibilityRole="header">
            {t('onboarding.profile.title')}
          </Text>
          <Text style={styles.lead}>{t('onboarding.profile.lead')}</Text>

          <View style={styles.identity}>
            <Avatar name={me.displayName} image={avatarSource} size={72} />
            <View style={styles.identityText}>
              <Text style={styles.name}>{me.displayName}</Text>
              <Button
                title={avatarSource ? t('onboarding.profile.changeAvatar') : t('onboarding.profile.pickAvatar')}
                variant="secondary"
                size="sm"
                icon="image-outline"
                onPress={pickImage}
              />
            </View>
          </View>
          <Text style={styles.hint}>{t('onboarding.profile.avatarHint')}</Text>
          <InlineError message={avatarError} />

          <View style={styles.block}>
            <Text style={styles.section} accessibilityRole="header">
              {t('onboarding.profile.areaSection')}
            </Text>
            {byCity.length === 0 ? <Text style={styles.hint}>{t('onboarding.profile.noAreas')}</Text> : null}
            {byCity.map(([city, items]) => (
              <View key={city} style={styles.cityGroup}>
                <Text style={styles.city}>{city}</Text>
                <View style={styles.chips}>
                  {items.map((a) => (
                    <Chip
                      key={a.id}
                      label={a.name}
                      selected={areaId === a.id}
                      onPress={() => setAreaId(areaId === a.id ? null : a.id)}
                    />
                  ))}
                </View>
              </View>
            ))}
          </View>

          <Input
            label={t('onboarding.profile.handicapLabel')}
            value={handicapText}
            onChangeText={(v) => {
              setHandicapText(v);
              setHandicapIssue(null);
            }}
            onBlur={() => {
              if (!handicap.ok) setHandicapIssue(handicap.error);
            }}
            placeholder={t('onboarding.profile.handicapPlaceholder')}
            keyboardType="decimal-pad"
            maxLength={4}
            errorText={handicapError}
            helperText={t('onboarding.profile.handicapHelper')}
          />

          <InlineError message={error ? messageFor(error) : null} />
          <Button
            title={t('common.signOut')}
            variant="ghost"
            icon="log-out-outline"
            onPress={signOut}
            loadingTitle={t('common.signingOut')}
          />
        </ScrollView>

        <BottomBar>
          <Button
            title={t('onboarding.profile.submit')}
            fullWidth
            disabled={(byCity.length > 0 && !areaId) || !handicap.ok}
            onPress={finish}
            loadingTitle={t('onboarding.profile.submitting')}
            accessibilityHint={areaId ? undefined : t('onboarding.profile.submitHint')}
          />
        </BottomBar>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.surface },
  content: { padding: spacing.lg, gap: spacing.lg },
  title: { ...typography.title, color: colors.text },
  lead: { ...typography.body, color: colors.textMuted },
  identity: { flexDirection: 'row', alignItems: 'center', gap: spacing.lg },
  identityText: { flex: 1, gap: spacing.sm, alignItems: 'flex-start' },
  name: { ...typography.heading, color: colors.text },
  hint: { ...typography.caption, color: colors.textMuted },
  block: { gap: spacing.md },
  section: { ...typography.heading, color: colors.text },
  cityGroup: { gap: spacing.sm },
  city: { ...typography.caption, fontFamily: typography.bodyStrong.fontFamily, color: colors.textMuted },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
});
