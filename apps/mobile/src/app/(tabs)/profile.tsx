import { router } from 'expo-router';

import { PlaceholderScreen } from '@/components/placeholder-screen';
import { Button } from '@/components/ui';

export default function ProfileScreen() {
  return (
    <PlaceholderScreen
      title="Hồ sơ"
      task="T07, T18"
      items={['Tên, ảnh, khu vực, handicap tự khai', 'Chia sẻ số điện thoại', 'Danh sách đã chặn', 'Yêu cầu xóa tài khoản']}>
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
