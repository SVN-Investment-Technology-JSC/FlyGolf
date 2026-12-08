import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text } from 'react-native';

import { InlineError } from '@/components/screen-state';
import { BottomBar, Button, Checkbox, Input } from '@/components/ui';
import { ApiError, authApi, messageFor } from '@/lib/api';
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
  const [nameError, setNameError] = useState<string | undefined>();
  const [error, setError] = useState<string | null>(null);

  const update = (patch: Partial<typeof draft>) => {
    const next = { ...draft, ...patch };
    setDraft(next);
    signupDraft.set(phone, next);
  };

  const name = draft.name.trim();
  const canSubmit = name.length > 0 && draft.terms && draft.privacy;

  async function createAccount() {
    if (name.length > NAME_MAX) {
      setNameError(`Tên tối đa ${NAME_MAX} ký tự.`);
      return;
    }
    setError(null);
    setNameError(undefined);
    try {
      await signIn(await authApi.verifyOtp({ phone, code, displayName: name, termsVersion: TERMS_VERSION }));
      signupDraft.clear(phone);
    } catch (e) {
      if (e instanceof ApiError && (e.fieldError('code') || e.code === 'RATE_LIMITED')) {
        // Mã hết hạn, sai hoặc đã thử quá số lần: về màn OTP để gửi mã mới; tên và lựa chọn vẫn giữ.
        signupDraft.setNotice(phone, messageFor(e));
        router.back();
        return;
      }
      const field = e instanceof ApiError ? e.fieldError('displayName') : undefined;
      if (field) setNameError(field.message);
      else setError(messageFor(e));
    }
  }

  return (
    <KeyboardAvoidingView style={styles.screen} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <Text style={styles.title} accessibilityRole="header">
          Tạo tài khoản
        </Text>
        <Text style={styles.lead}>Số này chưa có tài khoản FlyGolf. Cho chúng tôi biết tên của bạn để tạo tài khoản.</Text>

        <Input
          label="Tên hiển thị"
          value={draft.name}
          onChangeText={(v) => {
            update({ name: v });
            setNameError(undefined);
          }}
          placeholder="Ví dụ: Nguyễn Văn An"
          textContentType="name"
          autoComplete="name"
          autoCapitalize="words"
          maxLength={NAME_MAX}
          errorText={nameError}
          helperText="Thành viên trong Flight thấy tên này."
        />

        <Text style={styles.section}>Điều khoản</Text>
        <Checkbox
          label="Tôi đồng ý Điều khoản sử dụng"
          description="Bắt buộc"
          checked={draft.terms}
          onChange={(v) => update({ terms: v })}>
          <Button
            title="Xem điều khoản"
            variant="ghost"
            size="sm"
            onPress={() => router.push({ pathname: '/legal', params: { doc: 'terms' } })}
          />
        </Checkbox>
        <Checkbox
          label="Tôi đồng ý Chính sách riêng tư"
          description="Bắt buộc"
          checked={draft.privacy}
          onChange={(v) => update({ privacy: v })}>
          <Button
            title="Xem chính sách"
            variant="ghost"
            size="sm"
            onPress={() => router.push({ pathname: '/legal', params: { doc: 'privacy' } })}
          />
        </Checkbox>

        <InlineError message={error} />
      </ScrollView>

      <BottomBar>
        <Button
          title="Tạo tài khoản"
          fullWidth
          disabled={!canSubmit}
          onPress={createAccount}
          loadingTitle="Đang tạo tài khoản…"
          accessibilityHint={canSubmit ? undefined : 'Nhập tên và đồng ý cả hai văn bản để tiếp tục'}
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
