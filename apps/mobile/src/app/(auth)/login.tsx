import Ionicons from '@expo/vector-icons/Ionicons';
import { router } from 'expo-router';
import { useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { InlineError } from '@/components/screen-state';
import { BottomBar, Button, Input } from '@/components/ui';
import { authApi, messageFor } from '@/lib/api';
import { normalizePhone } from '@/lib/phone';
import { colors, radius, spacing, typography } from '@/theme';

/** S2: đăng nhập bằng số điện thoại (FR-01). Không có Apple, Google; chưa có OTP email (PO-3). */
export default function LoginScreen() {
  const [phone, setPhone] = useState('');
  const [touched, setTouched] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const normalized = normalizePhone(phone);
  const formatError = touched && phone.trim() !== '' && !normalized ? 'Số chưa đúng. Nhập số di động 10 số, ví dụ 0912 345 678.' : undefined;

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
      setError(messageFor(e));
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
            Chào mừng đến FlyGolf
          </Text>
          <Text style={styles.lead}>Đăng nhập bằng số điện thoại. Chúng tôi gửi mã 6 số để xác nhận, không cần mật khẩu.</Text>

          <Input
            label="Số điện thoại"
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
            helperText="Số di động Việt Nam"
          />
          <InlineError message={error} />
        </ScrollView>

        <BottomBar>
          <Button
            title="Nhận mã OTP"
            fullWidth
            disabled={!normalized}
            onPress={requestCode}
            loadingTitle="Đang gửi mã…"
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
