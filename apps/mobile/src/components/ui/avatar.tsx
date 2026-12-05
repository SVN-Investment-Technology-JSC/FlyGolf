import { Image, type ImageSource } from 'expo-image';
import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { colors, fontFamily, size as tokenSize } from '@/theme';

type Props = {
  /** Tên hiển thị, dùng cho chữ cái đầu và trình đọc màn hình. */
  name: string;
  /**
   * URL ảnh, hoặc ảnh trong app (`require(...)`). Lỗi tải thì rơi về chữ cái đầu.
   * `require` trả về số trên iOS/Android nhưng object trên web, nên chỉ gói `{ uri }` khi là chuỗi.
   */
  image?: string | number | ImageSource | null;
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

export function Avatar({ name, image, size = tokenSize.avatar }: Props) {
  const [failed, setFailed] = useState(false);
  const showImage = image != null && image !== '' && !failed;
  const box = { width: size, height: size, borderRadius: size / 2 };

  return (
    <View style={[styles.base, box]} accessibilityRole="image" accessibilityLabel={name}>
      {showImage ? (
        <Image
          source={typeof image === 'string' ? { uri: image } : image}
          style={box}
          contentFit="cover"
          transition={150}
          onError={() => setFailed(true)}
          accessible={false}
        />
      ) : (
        <Text style={[styles.initials, { fontSize: Math.round(size * 0.4) }]} maxFontSizeMultiplier={1.2}>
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
