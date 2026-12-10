import Ionicons from '@expo/vector-icons/Ionicons';
import { Tabs } from 'expo-router';
import type { ComponentProps } from 'react';
import { useTranslation } from 'react-i18next';
import { Text } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { colors, size, spacing, typography } from '@/theme';

type IconName = ComponentProps<typeof Ionicons>['name'];

// Tab đang chọn dùng icon đặc, tab khác dùng icon viền: không chỉ dựa vào màu.
// Tên tab dịch lúc render theo `tabs.<name>`.
const TABS = [
  { name: 'index', icon: 'search', iconOutline: 'search-outline' },
  { name: 'flights', icon: 'people', iconOutline: 'people-outline' },
  { name: 'trips', icon: 'calendar', iconOutline: 'calendar-outline' },
  { name: 'notifications', icon: 'notifications', iconOutline: 'notifications-outline' },
  { name: 'profile', icon: 'person-circle', iconOutline: 'person-circle-outline' },
] as const satisfies readonly { name: string; icon: IconName; iconOutline: IconName }[];

export default function TabLayout() {
  const insets = useSafeAreaInsets();
  const { t } = useTranslation();

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: colors.primary,
        tabBarInactiveTintColor: colors.textMuted,
        tabBarLabelStyle: typography.tabLabel,
        tabBarStyle: {
          backgroundColor: colors.surface,
          borderTopColor: colors.border,
          height: size.tabBarHeight + insets.bottom,
          paddingTop: spacing.sm,
          paddingBottom: Math.max(insets.bottom, spacing.sm),
        },
      }}>
      {TABS.map((tab) => {
        const title = t(`tabs.${tab.name}`);
        return (
        <Tabs.Screen
          key={tab.name}
          name={tab.name}
          options={{
            title,
            tabBarAccessibilityLabel: title,
            // Chữ lớn: nhãn tab giữ cỡ `typography.tabLabel` (đã lớn hơn mockup) để không bị cắt trong ô tab;
            // trình đọc màn hình vẫn đọc đủ tên tab.
            tabBarLabel: ({ color }) => (
              <Text style={[typography.tabLabel, { color }]} numberOfLines={1} maxFontSizeMultiplier={1}>
                {title}
              </Text>
            ),
            tabBarIcon: ({ color, focused }) => (
              <Ionicons name={focused ? tab.icon : tab.iconOutline} color={color as string} size={24} />
            ),
          }}
        />
        );
      })}
    </Tabs>
  );
}
