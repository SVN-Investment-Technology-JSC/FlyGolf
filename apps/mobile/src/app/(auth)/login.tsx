import Ionicons from '@expo/vector-icons/Ionicons';
import { router } from 'expo-router';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { InlineError } from '@/components/screen-state';
import { BottomBar, Button, Input } from '@/components/ui';
import { authApi, messageFor } from '@/lib/api';
import { normalizePhone } from '@/lib/phone';
import { colors, radius, spacing, typography } from '@/theme';

/** S2: đăng nhập bằng số điện thoại (FR-01). Không có Apple, Google; chưa có OTP email (PO-3). */
export default function LoginScreen() {
  const { t } = useTranslation();
  const [phone, setPhone] = useState('');
  const [touched, setTouched] = useState(false);
  // Lưu lỗi gốc, dịch lúc render: đổi ngôn ngữ thì câu đổi theo.
  const [error, setError] = useState<unknown>(null);

  const normalized = normalizePhone(phone);
  const formatError = touched && phone.trim() !== '' && !normalized ? t('validation.phone.INVALID') : undefined;

  async function requestCode() {
    if (!normalized) {
      setTouched(true);
      return;
    }
    setError(null);
    try {
      const r = await authApi.requestOtp(normalized);
      router.push({ pathname: '/otp', params: { phone: normalized, resendAfter: String(r.resendAfterSeconds) } });
    } catch (e) {
      setError(e);
    }
  }

  return (
    <SafeAreaView style={styles.screen} edges={['top']}>
      <KeyboardAvoidingView style={styles.screen} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
          <View style={styles.mark} accessible={false}>
            <Ionicons name="golf" size={32} color={colors.primary} />
          </View>
          <Text style={styles.title} accessibilityRole="header">
            {t('auth.login.title')}
          </Text>
          <Text style={styles.lead}>{t('auth.login.lead')}</Text>

          <Input
            label={t('auth.login.phoneLabel')}
            prefix="+84"
            value={phone}
            onChangeText={(v) => {
              setPhone(v);
              setError(null);
            }}
            onBlur={() => setTouched(true)}
            placeholder="912 345 678"
            keyboardType="phone-pad"
            textContentType="telephoneNumber"
            autoComplete="tel"
            returnKeyType="done"
            onSubmitEditing={requestCode}
            maxLength={16}
            errorText={formatError}
            helperText={t('auth.login.phoneHelper')}
          />
          <InlineError message={error ? messageFor(error, 'otpRequest') : null} />
        </ScrollView>

        <BottomBar>
          <Button
            title={t('auth.login.submit')}
            fullWidth
            disabled={!normalized}
            onPress={requestCode}
            loadingTitle={t('auth.login.submitting')}
          />
        </BottomBar>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.surface },
  content: { padding: spacing.lg, paddingTop: spacing.xxl, gap: spacing.lg },
  mark: {
    width: 56,
    height: 56,
    borderRadius: radius.card,
    backgroundColor: colors.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: { ...typography.title, color: colors.text },
  lead: { ...typography.body, color: colors.textMuted },
});
