import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text } from 'react-native';

import { InlineError } from '@/components/screen-state';
import { BottomBar, Button, Checkbox, Input } from '@/components/ui';
import { ApiError, authApi, fieldMessage, messageFor } from '@/lib/api';
import type { FieldErrorItem } from '@/lib/api/errors';
import { useSession } from '@/lib/auth/session';
import { signupDraft } from '@/lib/auth/signup-draft';
import { TERMS_VERSION } from '@/lib/legal';
import { colors, spacing, typography } from '@/theme';

const NAME_MAX = 60; // khớp kiểm tra của POST /auth/otp/verify

/**
 * S4 + tên của S5: số chưa có tài khoản. Theo T06, tên và đồng ý điều khoản gửi kèm bước xác nhận OTP
 * (cùng mã), API tạo tài khoản golfer và ghi phiên bản điều khoản (FR-03).
 * Ô chia sẻ số điện thoại làm ở T18.S7 (API thuộc SE1 T13).
 */
export default function RegisterScreen() {
  const { phone = '', code = '' } = useLocalSearchParams<{ phone: string; code: string }>();
  const { signIn } = useSession();
  const [draft, setDraft] = useState(() => signupDraft.get(phone));
  const { t } = useTranslation();
  // Lưu lỗi gốc, dịch lúc render.
  const [nameIssue, setNameIssue] = useState<'tooLong' | FieldErrorItem | null>(null);
  const [error, setError] = useState<unknown>(null);
  const nameError =
    nameIssue === 'tooLong' ? t('auth.register.nameTooLong', { max: NAME_MAX }) : nameIssue ? fieldMessage(nameIssue) : undefined;

  const update = (patch: Partial<typeof draft>) => {
    const next = { ...draft, ...patch };
    setDraft(next);
    signupDraft.set(phone, next);
  };

  const name = draft.name.trim();
  const canSubmit = name.length > 0 && draft.terms && draft.privacy;

  async function createAccount() {
    if (name.length > NAME_MAX) {
      setNameIssue('tooLong');
      return;
    }
    setError(null);
    setNameIssue(null);
    try {
      await signIn(await authApi.verifyOtp({ phone, code, displayName: name, termsVersion: TERMS_VERSION }));
      signupDraft.clear(phone);
    } catch (e) {
      if (e instanceof ApiError && (e.fieldError('code') || e.code === 'RATE_LIMITED')) {
        // Mã hết hạn, sai hoặc đã thử quá số lần: về màn OTP để gửi mã mới; tên và lựa chọn vẫn giữ.
        signupDraft.setNotice(phone, e);
        router.back();
        return;
      }
      const field = e instanceof ApiError ? e.fieldError('displayName') : undefined;
      if (field) setNameIssue(field);
      else setError(e);
    }
  }

  return (
    <KeyboardAvoidingView style={styles.screen} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <Text style={styles.title} accessibilityRole="header">
          {t('auth.register.title')}
        </Text>
        <Text style={styles.lead}>{t('auth.register.lead')}</Text>

        <Input
          label={t('auth.register.nameLabel')}
          value={draft.name}
          onChangeText={(v) => {
            update({ name: v });
            setNameIssue(null);
          }}
          placeholder={t('auth.register.namePlaceholder')}
          textContentType="name"
          autoComplete="name"
          autoCapitalize="words"
          maxLength={NAME_MAX}
          errorText={nameError}
          helperText={t('auth.register.nameHelper')}
        />

        <Text style={styles.section}>{t('auth.register.termsSection')}</Text>
        <Checkbox
          label={t('auth.register.agreeTerms')}
          description={t('common.required')}
          checked={draft.terms}
          onChange={(v) => update({ terms: v })}>
          <Button
            title={t('auth.register.viewTerms')}
            variant="ghost"
            size="sm"
            onPress={() => router.push({ pathname: '/legal', params: { doc: 'terms' } })}
          />
        </Checkbox>
        <Checkbox
          label={t('auth.register.agreePrivacy')}
          description={t('common.required')}
          checked={draft.privacy}
          onChange={(v) => update({ privacy: v })}>
          <Button
            title={t('auth.register.viewPrivacy')}
            variant="ghost"
            size="sm"
            onPress={() => router.push({ pathname: '/legal', params: { doc: 'privacy' } })}
          />
        </Checkbox>

        <InlineError message={error ? messageFor(error) : null} />
      </ScrollView>

      <BottomBar>
        <Button
          title={t('auth.register.submit')}
          fullWidth
          disabled={!canSubmit}
          onPress={createAccount}
          loadingTitle={t('auth.register.submitting')}
          accessibilityHint={canSubmit ? undefined : t('auth.register.submitHint')}
        />
      </BottomBar>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.surface },
  content: { padding: spacing.lg, gap: spacing.lg },
  title: { ...typography.title, color: colors.text },
  lead: { ...typography.body, color: colors.textMuted },
  section: { ...typography.heading, color: colors.text, marginTop: spacing.sm },
});
