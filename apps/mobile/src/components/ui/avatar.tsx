import { Image } from 'expo-image';
import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { colors, fontFamily, size as tokenSize } from '@/theme';

type Props = {
  /** Tên hiển thị, dùng cho chữ cái đầu và trình đọc màn hình. */
  name: string;
  uri?: string | null;
  size?: number;
};

/** Chữ cái đầu của hai từ cuối, giữ dấu: "Nguyễn Minh Anh" → "MA", "Đỗ Quốc Việt" → "QV". */
export function initialsOf(name: string): string {
  const words = name.trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return '?';
  return words
    .slice(-2)
    .map((w) => w.charAt(0).toLocaleUpperCase('vi-VN'))
    .join('');
}

export function Avatar({ name, uri, size = tokenSize.avatar }: Props) {
  const [failed, setFailed] = useState(false);
  const showImage = Boolean(uri) && !failed;
  const box = { width: size, height: size, borderRadius: size / 2 };

  return (
    <View style={[styles.base, box]} accessibilityRole="image" accessibilityLabel={name}>
      {showImage ? (
        <Image
          source={{ uri: uri as string }}
          style={box}
          contentFit="cover"
          transition={150}
          onError={() => setFailed(true)}
          accessible={false}
        />
      ) : (
        <Text style={[styles.initials, { fontSize: Math.round(size * 0.4) }]} allowFontScaling={false}>
          {initialsOf(name)}
        </Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  base: {
    backgroundColor: colors.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  initials: { fontFamily: fontFamily.semibold, color: colors.primary },
});
