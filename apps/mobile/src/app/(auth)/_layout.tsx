import { Stack } from 'expo-router';
import { useTranslation } from 'react-i18next';

import { colors, typography } from '@/theme';

// Nhóm không có index: không đặt thì Expo Router mở màn có tên ngắn nhất (otp) khi chưa đăng nhập.
export const unstable_settings = { anchor: 'login' };

export default function AuthLayout() {
  const { t } = useTranslation();
  return (
    <Stack
      screenOptions={{
        headerTitle: '',
        headerShadowVisible: false,
        headerTintColor: colors.primary,
        headerBackTitle: t('common.back'),
        headerTitleStyle: { fontFamily: typography.heading.fontFamily },
        headerStyle: { backgroundColor: colors.surface },
        contentStyle: { backgroundColor: colors.surface },
      }}>
      <Stack.Screen name="login" options={{ headerShown: false }} />
      <Stack.Screen name="legal" options={{ presentation: 'modal' }} />
    </Stack>
  );
}
