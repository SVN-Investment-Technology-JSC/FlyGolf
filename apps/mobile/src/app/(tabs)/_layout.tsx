import Ionicons from '@expo/vector-icons/Ionicons';
import { Tabs } from 'expo-router';
import type { ComponentProps } from 'react';
import { Text } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { colors, size, spacing, typography } from '@/theme';

type IconName = ComponentProps<typeof Ionicons>['name'];

// Tab đang chọn dùng icon đặc, tab khác dùng icon viền: không chỉ dựa vào màu.
const TABS: { name: string; title: string; icon: IconName; iconOutline: IconName }[] = [
  { name: 'index', title: 'Khám phá', icon: 'search', iconOutline: 'search-outline' },
  { name: 'flights', title: 'Flight', icon: 'people', iconOutline: 'people-outline' },
  { name: 'trips', title: 'Chuyến', icon: 'calendar', iconOutline: 'calendar-outline' },
  { name: 'notifications', title: 'Thông báo', icon: 'notifications', iconOutline: 'notifications-outline' },
  { name: 'profile', title: 'Hồ sơ', icon: 'person-circle', iconOutline: 'person-circle-outline' },
];

export default function TabLayout() {
  const insets = useSafeAreaInsets();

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
      {TABS.map((tab) => (
        <Tabs.Screen
          key={tab.name}
          name={tab.name}
          options={{
            title: tab.title,
            tabBarAccessibilityLabel: tab.title,
            // Chữ lớn: nhãn tab giữ cỡ `typography.tabLabel` (đã lớn hơn mockup) để không bị cắt trong ô tab;
            // trình đọc màn hình vẫn đọc đủ tên tab.
            tabBarLabel: ({ color }) => (
              <Text style={[typography.tabLabel, { color }]} numberOfLines={1} maxFontSizeMultiplier={1}>
                {tab.title}
              </Text>
            ),
            tabBarIcon: ({ color, focused }) => (
              <Ionicons name={focused ? tab.icon : tab.iconOutline} color={color as string} size={24} />
            ),
          }}
        />
      ))}
    </Tabs>
  );
}
