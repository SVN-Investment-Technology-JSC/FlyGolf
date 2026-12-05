import { StyleSheet, Text, View } from 'react-native';

import {
  colors,
  radius,
  spacing,
  statusTag,
  typography,
  type CourseRequestStatusKey,
  type FlightStatusKey,
} from '@/theme';

// `status` nhận thẳng giá trị enum từ API (`flight.status`, `courseRequest.status`).
// Tag luôn có chữ, không chỉ dùng màu (BRD v4; tách "Đủ người" với "Sân đã xác nhận", BR-06).
type Props =
  | { kind: 'flight'; status: FlightStatusKey }
  | { kind: 'courseRequest'; status: CourseRequestStatusKey };

export function StatusTag(props: Props) {
  const tag =
    props.kind === 'flight' ? statusTag.flight[props.status] : statusTag.courseRequest[props.status];
  // Tag nền trắng nhạt cần viền để không lẫn vào thẻ trắng.
  const needsBorder = tag.bg === colors.surfaceMuted;

  return (
    <View
      style={[styles.tag, { backgroundColor: tag.bg }, needsBorder && styles.border]}
      accessibilityRole="text"
      accessibilityLabel={`Trạng thái: ${tag.label}`}>
      <Text style={[styles.label, { color: tag.fg }]} numberOfLines={1}>
        {tag.label}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  tag: {
    alignSelf: 'flex-start',
    borderRadius: radius.tag,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
  },
  border: { borderWidth: 1, borderColor: colors.border },
  label: { ...typography.tag },
});
