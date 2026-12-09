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
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';

import { ErrorScreen, LoadingScreen } from '@/components/screen-state';
import '@/i18n/i18n';
import { loadSavedLanguage } from '@/i18n/language';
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
  // Đọc ngôn ngữ đã chọn trước màn đầu, để màn không đổi chữ ngay sau khi hiện.
  const [languageReady, setLanguageReady] = useState(false);
  useEffect(() => {
    loadSavedLanguage().finally(() => setLanguageReady(true));
  }, []);

  if ((!loaded && !error) || !languageReady) return null;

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
  const { t } = useTranslation();

  // Giữ splash tới khi đọc xong token và GET /me.
  useEffect(() => {
    if (status !== 'loading') SplashScreen.hideAsync();
  }, [status]);

  if (status === 'loading') return <LoadingScreen label={t('boot.loading')} />;
  if (bootError) {
    return <ErrorScreen title={t('boot.errorTitle')} message={messageFor(bootError)} onRetry={retryBoot} />;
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
