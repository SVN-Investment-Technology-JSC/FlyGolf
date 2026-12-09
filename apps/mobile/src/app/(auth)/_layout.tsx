import { Stack } from 'expo-router';

import { colors, typography } from '@/theme';

// Nhóm không có index: không đặt thì Expo Router mở màn có tên ngắn nhất (otp) khi chưa đăng nhập.
export const unstable_settings = { initialRouteName: 'login' };

export default function AuthLayout() {
  return (
    <Stack
      screenOptions={{
        headerTitle: '',
        headerShadowVisible: false,
        headerTintColor: colors.primary,
        headerBackTitle: 'Quay lại',
        headerTitleStyle: { fontFamily: typography.heading.fontFamily },
        headerStyle: { backgroundColor: colors.surface },
        contentStyle: { backgroundColor: colors.surface },
      }}>
      <Stack.Screen name="login" options={{ headerShown: false }} />
      <Stack.Screen name="legal" options={{ presentation: 'modal' }} />
    </Stack>
  );
}
