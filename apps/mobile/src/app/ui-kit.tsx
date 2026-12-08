import { Stack } from 'expo-router';
import { useState, type ReactNode } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';

import {
  Avatar,
  BottomBar,
  Button,
  Card,
  Checkbox,
  Chip,
  Input,
  Segmented,
  StatusTag,
} from '@/components/ui';
import { InlineError } from '@/components/screen-state';
import {
  colors,
  spacing,
  statusTag,
  typography,
  type CourseRequestStatusKey,
  type FlightStatusKey,
} from '@/theme';

// Màn mẫu của T03: đủ biến thể của các component cơ sở, chữ tiếng Việt có dấu.
// Chỉ mở từ tab Hồ sơ ở bản dev. Dữ liệu viết cứng, không gọi API.

const sampleAvatar = require('../../assets/images/icon.png') as number;

const AREAS = ['Tất cả', 'Hà Nội', 'Hưng Yên', 'Vĩnh Phúc'] as const;
const AUDIENCES = [
  { value: 'single_join', label: 'Lẻ ghép flight' },
  { value: 'full_group', label: 'Nhóm đủ người' },
] as const;
type Audience = (typeof AUDIENCES)[number]['value'];

const flightStatuses = Object.keys(statusTag.flight) as FlightStatusKey[];
const requestStatuses = Object.keys(statusTag.courseRequest) as CourseRequestStatusKey[];

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

export default function UiKitScreen() {
  const [area, setArea] = useState<(typeof AREAS)[number]>('Tất cả');
  const [audience, setAudience] = useState<Audience>('single_join');
  const [courseName, setCourseName] = useState('');
  const [cardTaps, setCardTaps] = useState(0);
  const [joinCount, setJoinCount] = useState(0);
  const [disabledTaps, setDisabledTaps] = useState(0);
  const [terms, setTerms] = useState(false);
  const [privacy, setPrivacy] = useState(true);

  return (
    <View style={styles.screen}>
      <Stack.Screen
        options={{
          headerShown: true,
          title: 'Bộ component',
          headerBackTitle: 'Hồ sơ',
          headerTitleStyle: { fontFamily: typography.heading.fontFamily },
          headerTintColor: colors.primary,
        }}
      />
      <ScrollView contentContainerStyle={styles.content}>
        <Section title="Button">
          <Button title="Tạo Flight" icon="add" fullWidth onPress={() => undefined} />
          <Button title="Xem chi tiết sân" variant="secondary" fullWidth onPress={() => undefined} />
          <View style={styles.row}>
            <Button title="Bỏ qua" variant="ghost" size="sm" onPress={() => undefined} />
            <Button title="Hủy Flight" variant="danger" size="sm" onPress={() => undefined} />
          </View>
          <Button title="Đang gửi yêu cầu" loading loadingTitle="Đang gửi…" fullWidth />
          <Button
            title="Không bấm được"
            disabled
            fullWidth
            onPress={() => setDisabledTaps((n) => n + 1)}
          />
          <Text style={styles.caption}>Lượt bấm nút tắt: {disabledTaps}</Text>
        </Section>

        <Section title="Input">
          <Input
            label="Tên sân"
            placeholder="Ví dụ: Sân golf Long Biên"
            leftIcon="search"
            value={courseName}
            onChangeText={setCourseName}
            helperText="Chữ gợi ý hiện dưới ô nhập"
          />
          <Input
            label="Số người"
            value="6"
            keyboardType="number-pad"
            errorText="Sân cho tối đa 4 người"
          />
          <Input label="Khu vực" value="Hà Nội" editable={false} helperText="Lấy từ hồ sơ của bạn" />
        </Section>

        <Section title="Checkbox">
          <Checkbox label="Tôi đồng ý Điều khoản sử dụng" description="Bắt buộc" checked={terms} onChange={setTerms} />
          <Checkbox label="Tôi đồng ý Chính sách riêng tư" description="Bắt buộc" checked={privacy} onChange={setPrivacy} />
          <Checkbox label="Ô không bấm được" checked={false} onChange={() => undefined} disabled />
        </Section>

        <Section title="InlineError">
          <InlineError message="Mã OTP không đúng." />
          <Text style={styles.caption}>Màn LoadingScreen và ErrorScreen dùng cả trang, xem ở màn hồ sơ lần đầu.</Text>
        </Section>

        <Section title="Card">
          <Card>
            <Text style={styles.strong}>Sân golf Long Biên</Text>
            <Text style={styles.caption}>Hà Nội · 27 hố · Đối tác đã xác minh</Text>
          </Card>
          <Card onPress={() => setCardTaps((n) => n + 1)} accessibilityLabel="Thẻ bấm được">
            <Text style={styles.strong}>Thẻ bấm được</Text>
            <Text style={styles.caption}>Đã bấm {cardTaps} lần</Text>
          </Card>
          <Card tone="warning">
            <Text style={styles.strong}>Sân đề xuất giờ khác</Text>
            <Text style={styles.caption}>07:30 thay vì 06:30, thứ Bảy 06/12. Mọi thành viên cần xác nhận lại.</Text>
          </Card>
        </Section>

        <Section title="StatusTag">
          <Text style={styles.caption}>Flight</Text>
          <View style={styles.wrapRow}>
            {flightStatuses.map((s) => (
              <StatusTag key={s} kind="flight" status={s} />
            ))}
          </View>
          <Text style={styles.caption}>Yêu cầu sân</Text>
          <View style={styles.wrapRow}>
            {requestStatuses.map((s) => (
              <StatusTag key={s} kind="courseRequest" status={s} />
            ))}
          </View>
        </Section>

        <Section title="Chip">
          <View style={styles.wrapRow}>
            {AREAS.map((a) => (
              <Chip key={a} label={a} selected={area === a} onPress={() => setArea(a)} />
            ))}
            <Chip label="Đà Nẵng (chưa có sân)" disabled />
          </View>
          <Text style={styles.caption}>Đang chọn: {area}</Text>
        </Section>

        <Section title="Segmented">
          <Segmented
            options={AUDIENCES}
            value={audience}
            onChange={setAudience}
            accessibilityLabel="Đối tượng"
          />
          <Text style={styles.caption}>
            {audience === 'single_join'
              ? 'Lẻ ghép flight: tối đa 4 người kể cả Host, tuyển thêm người lạ.'
              : 'Nhóm đủ người: 2–4 người, không tuyển thêm.'}
          </Text>
        </Section>

        <Section title="Avatar">
          <View style={styles.row}>
            <Avatar name="Nguyễn Minh Anh" />
            <Avatar name="Nguyễn Thị Ánh Tuyết" image={sampleAvatar} />
            <Avatar name="Đỗ Quốc Việt" image="https://invalid.example/avatar.png" />
            <Avatar name="Trần Ngọc Hưng" size={48} />
          </View>
          <Text style={styles.caption}>Không ảnh · ảnh trong app · ảnh lỗi · cỡ 48</Text>
        </Section>

        <Section title="Ghép thử: thẻ Flight">
          <Card onPress={() => undefined} accessibilityLabel="Flight thứ Bảy 06/12, 06:30">
            <View style={styles.between}>
              <Text style={styles.strong}>T7, 06/12 · 06:30</Text>
              <StatusTag kind="flight" status="recruiting" />
            </View>
            <Text style={styles.caption}>Sân golf Long Biên · Lẻ ghép flight</Text>
            <View style={styles.between}>
              <View style={styles.row}>
                <Avatar name="Nguyễn Minh Anh" size={32} />
                <Avatar name="Đỗ Quốc Việt" size={32} />
              </View>
              <Text style={styles.body}>Còn 2 chỗ · 2/4 người</Text>
            </View>
          </Card>
          <Text style={styles.caption}>Lượt gửi yêu cầu xin vào: {joinCount}</Text>
        </Section>
      </ScrollView>

      <BottomBar>
        <Button
          title="Xin vào Flight"
          loadingTitle="Đang gửi…"
          fullWidth
          onPress={async () => {
            await wait(1500);
            setJoinCount((n) => n + 1);
          }}
        />
      </BottomBar>
    </View>
  );
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <View style={styles.section}>
      <Text style={styles.heading}>{title}</Text>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.surfaceMuted },
  content: { padding: spacing.lg, gap: spacing.xl },
  section: { gap: spacing.md },
  heading: { ...typography.heading, color: colors.text },
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  wrapRow: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  between: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: spacing.sm },
  strong: { ...typography.bodyStrong, color: colors.text },
  body: { ...typography.body, color: colors.text },
  caption: { ...typography.caption, color: colors.textMuted },
});
