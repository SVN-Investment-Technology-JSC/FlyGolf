import { useTranslation } from 'react-i18next';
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
  const { t } = useTranslation();
  const tag =
    props.kind === 'flight' ? statusTag.flight[props.status] : statusTag.courseRequest[props.status];
  const label = props.kind === 'flight' ? t(`statusTag.flight.${props.status}`) : t(`statusTag.courseRequest.${props.status}`);
  // Tag nền nhạt cần viền để không lẫn vào thẻ trắng. Tag khác dùng viền cùng màu nền
  // để mọi tag cao bằng nhau.
  const borderColor = tag.bg === colors.surfaceMuted ? colors.border : tag.bg;

  return (
    <View
      style={[styles.tag, { backgroundColor: tag.bg, borderColor }]}
      accessibilityRole="text"
      accessibilityLabel={t('statusTag.a11y', { label })}>
      <Text style={[styles.label, { color: tag.fg }]} numberOfLines={1}>
        {label}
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
    borderWidth: 1,
  },
  label: { ...typography.tag },
});
