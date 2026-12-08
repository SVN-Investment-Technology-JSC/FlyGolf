import { router } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';

import { PlaceholderScreen } from '@/components/placeholder-screen';
import { Avatar, Button, Card } from '@/components/ui';
import { fullAssetUrl } from '@/lib/api';
import { useSession } from '@/lib/auth/session';
import { colors, spacing, typography } from '@/theme';

export default function ProfileScreen() {
  const { me, signOut } = useSession();
  const profile = me?.profile;
  const facts = [
    profile?.region ? `Khu vực: ${profile.region}` : null,
    profile?.handicap != null ? `Handicap tự khai: ${profile.handicap}` : null,
  ].filter(Boolean);

  return (
    <PlaceholderScreen
      title="Hồ sơ"
      task="T18"
      items={['Sửa hồ sơ', 'Chia sẻ số điện thoại', 'Danh sách đã chặn', 'Yêu cầu xóa tài khoản']}>
      {me ? (
        <Card>
          <View style={styles.identity}>
            <Avatar name={me.displayName} image={fullAssetUrl(me.avatarUrl)} size={56} />
            <View style={styles.text}>
              <Text style={styles.name}>{me.displayName}</Text>
              {facts.map((f) => (
                <Text key={f} style={styles.fact}>
                  {f}
                </Text>
              ))}
            </View>
          </View>
        </Card>
      ) : null}

      <Button title="Đăng xuất" variant="danger" icon="log-out-outline" fullWidth onPress={signOut} loadingTitle="Đang đăng xuất…" />

      {/* Màn mẫu bộ component (T03), chỉ có ở bản dev. */}
      {__DEV__ ? (
        <Button
          title="Bộ component (dev)"
          variant="secondary"
          icon="color-palette-outline"
          fullWidth
          onPress={() => router.push('/ui-kit')}
        />
      ) : null}
    </PlaceholderScreen>
  );
}

const styles = StyleSheet.create({
  identity: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  text: { flex: 1, gap: 2 },
  name: { ...typography.heading, color: colors.text },
  fact: { ...typography.caption, color: colors.textMuted },
});
