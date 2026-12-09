import { Redirect, router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { useCallback, useEffect, useRef, useState, type ComponentRef } from 'react';
import { useTranslation } from 'react-i18next';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';

import { InlineError } from '@/components/screen-state';
import { Button } from '@/components/ui';
import { ApiError, authApi, messageFor, type ErrorContext } from '@/lib/api';
import { useSession } from '@/lib/auth/session';
import { signupDraft } from '@/lib/auth/signup-draft';
import { formatPhone } from '@/lib/phone';
import { colors, radius, size, spacing, typography } from '@/theme';

const LENGTH = 6;

const mmss = (s: number) => `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;

/** Số chưa có tài khoản: API trả 422 đòi `displayName`, `termsVersion` và chưa dùng mã (T06). */
function needsSignup(e: unknown): boolean {
  return e instanceof ApiError && e.code === 'VALIDATION_FAILED' && Boolean(e.fieldError('displayName') || e.fieldError('termsVersion'));
}

/** S3: nhập mã OTP 6 số (NFR-03: gửi lại sau 60 giây, sai tối đa 5 lần mỗi mã). */
export default function OtpScreen() {
  const params = useLocalSearchParams<{ phone: string; resendAfter?: string }>();
  const phone = params.phone ?? '';
  const { signIn } = useSession();

  const inputRef = useRef<ComponentRef<typeof TextInput>>(null);
  const [code, setCode] = useState('');
  const { t } = useTranslation();
  // Lưu lỗi gốc kèm ngữ cảnh, dịch lúc render.
  const [error, setError] = useState<{ error: unknown; context: ErrorContext } | null>(null);
  const [verifying, setVerifying] = useState(false);
  const [secondsLeft, setSecondsLeft] = useState(() => Number(params.resendAfter) || 60);

  useEffect(() => {
    if (secondsLeft <= 0) return;
    const t = setTimeout(() => setSecondsLeft((s) => s - 1), 1000);
    return () => clearTimeout(t);
  }, [secondsLeft]);

  // Quay lại từ màn Tạo tài khoản vì mã hết hạn hoặc sai: hiện lời nhắn, xoá ô mã.
  useFocusEffect(
    useCallback(() => {
      const notice = signupDraft.takeNotice(phone);
      if (notice) {
        setError({ error: notice, context: 'otpVerify' });
        setCode('');
      }
    }, [phone]),
  );

  async function verify(value: string) {
    setVerifying(true);
    setError(null);
    try {
      await signIn(await authApi.verifyOtp({ phone, code: value }));
      // Thành công: SessionProvider đổi trạng thái, Router tự chuyển sang nhóm màn kế tiếp.
    } catch (e) {
      if (needsSignup(e)) {
        router.push({ pathname: '/register', params: { phone, code: value } });
        return;
      }
      setError({ error: e, context: 'otpVerify' });
      setCode('');
      inputRef.current?.focus();
    } finally {
      setVerifying(false);
    }
  }

  function onChange(text: string) {
    // Không khoá ô bằng editable khi đang kiểm mã: iOS sẽ bỏ focus và đóng bàn phím (F10).
    if (verifying) return;
    const digits = text.replace(/\D/g, '').slice(0, LENGTH);
    setCode(digits);
    if (error) setError(null);
    if (digits.length === LENGTH) verify(digits);
  }

  async function resend() {
    setError(null);
    try {
      const r = await authApi.requestOtp(phone);
      setCode('');
      setSecondsLeft(r.resendAfterSeconds);
      inputRef.current?.focus();
    } catch (e) {
      setError({ error: e, context: 'otpRequest' });
    }
  }

  // Vào màn này không có số (mở thẳng link, khôi phục lịch sử): quay về nhập số.
  if (!phone) return <Redirect href="/login" />;

  return (
    <ScrollView style={styles.screen} contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
      <Text style={styles.title} accessibilityRole="header">
        {t('auth.otp.title')}
      </Text>
      <Text style={styles.lead}>{t('auth.otp.sentTo', { phone: formatPhone(phone) })}</Text>

      <Pressable onPress={() => inputRef.current?.focus()} accessible={false}>
        <View style={styles.cells} accessible={false} importantForAccessibility="no-hide-descendants">
          {Array.from({ length: LENGTH }, (_, i) => {
            const active = i === Math.min(code.length, LENGTH - 1) && !verifying;
            return (
              <View key={i} style={[styles.cell, active && styles.cellActive, error && styles.cellError]}>
                <Text style={styles.digit}>{code[i] ?? ''}</Text>
              </View>
            );
          })}
        </View>
        <TextInput
          ref={inputRef}
          value={code}
          onChangeText={onChange}
          autoFocus
          keyboardType="number-pad"
          textContentType="oneTimeCode"
          autoComplete="sms-otp"
          maxLength={LENGTH}
          caretHidden
          accessibilityLabel={t('auth.otp.a11yInput', { count: code.length })}
          style={styles.hiddenInput}
        />
      </Pressable>

      {verifying ? (
        <View style={styles.row} accessibilityLiveRegion="polite">
          <ActivityIndicator color={colors.primary} />
          <Text style={styles.lead}>{t('auth.otp.verifying')}</Text>
        </View>
      ) : null}
      <InlineError message={error ? messageFor(error.error, error.context) : null} />

      <View style={styles.actions}>
        {secondsLeft > 0 ? (
          <Text style={styles.lead} accessibilityLiveRegion="polite">
            {t('auth.otp.resendIn', { time: mmss(secondsLeft) })}
          </Text>
        ) : (
          <Button
            title={t('auth.otp.resend')}
            variant="secondary"
            icon="refresh"
            onPress={resend}
            loadingTitle={t('auth.otp.resending')}
          />
        )}
        <Button title={t('auth.otp.changePhone')} variant="ghost" onPress={() => router.back()} />
      </View>
    </ScrollView>
  );
}

const CELL = 48;

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.surface },
  content: { padding: spacing.lg, gap: spacing.lg },
  title: { ...typography.title, color: colors.text },
  lead: { ...typography.body, color: colors.textMuted },
  cells: { flexDirection: 'row', justifyContent: 'space-between', gap: spacing.sm },
  cell: {
    flex: 1,
    maxWidth: CELL + 8,
    height: size.inputHeight + 8,
    borderRadius: radius.input,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surfaceInput,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cellActive: { borderColor: colors.primary, borderWidth: 1.5, backgroundColor: colors.surface },
  cellError: { borderColor: colors.danger },
  digit: { ...typography.title, color: colors.text },
  // Ô nhập thật nằm phủ lên hàng ô số, trong suốt: giữ được gợi ý mã từ SMS của iOS và Android.
  hiddenInput: { ...StyleSheet.absoluteFill, opacity: 0.011, color: 'transparent' },
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  actions: { gap: spacing.sm, alignItems: 'flex-start' },
});
