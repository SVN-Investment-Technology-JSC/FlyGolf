import {
  Inter_400Regular,
  Inter_500Medium,
  Inter_600SemiBold,
  Inter_700Bold,
  useFonts,
} from '@expo-google-fonts/inter';
import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';

import { ErrorScreen, LoadingScreen } from '@/components/screen-state';
import { messageFor } from '@/lib/api';
import { SessionProvider, useSession } from '@/lib/auth/session';

SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  const [loaded, error] = useFonts({
    Inter_400Regular,
    Inter_500Medium,
    Inter_600SemiBold,
    Inter_700Bold,
  });

  if (!loaded && !error) return null;

  return (
    <SessionProvider>
      <StatusBar style="dark" />
      <RootNavigator />
    </SessionProvider>
  );
}

/**
 * Chặn màn theo phiên (Expo Router `Stack.Protected`): mỗi lúc chỉ một nhóm mở; phiên đổi thì
 * Router tự chuyển nhóm và bỏ lịch sử màn cũ, nên không quay lại màn đăng nhập bằng nút Back.
 * Đây chỉ là chặn giao diện; quyền thật do API kiểm (NFR-01).
 */
function RootNavigator() {
  const { status, bootError, retryBoot } = useSession();

  // Giữ splash tới khi đọc xong token và GET /me.
  useEffect(() => {
    if (status !== 'loading') SplashScreen.hideAsync();
  }, [status]);

  if (status === 'loading') return <LoadingScreen label="Đang mở FlyGolf…" />;
  if (bootError) {
    return <ErrorScreen title="Chưa mở được tài khoản" message={messageFor(bootError)} onRetry={retryBoot} />;
  }

  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Protected guard={status === 'signedOut'}>
        <Stack.Screen name="(auth)" />
      </Stack.Protected>
      <Stack.Protected guard={status === 'onboarding'}>
        <Stack.Screen name="(onboarding)" />
      </Stack.Protected>
      <Stack.Protected guard={status === 'signedIn'}>
        <Stack.Screen name="(tabs)" />
        <Stack.Screen name="ui-kit" />
      </Stack.Protected>
    </Stack>
  );
}
