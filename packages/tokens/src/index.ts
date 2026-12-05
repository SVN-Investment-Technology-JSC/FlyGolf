// FlyGolf design tokens: trích từ golf_app_mockup.html, chỉnh cho MVP (BRD v4)
// Dùng chung cho apps/mobile (Expo) và apps/web (Next.js, Tailwind).
//
// Ghi chú:
// - Khung điện thoại trong mockup rộng 290px, màn hình thật khoảng 375–393pt,
//   nên cỡ chữ và khoảng cách đã được nhân khoảng 1,25 so với mockup.
// - Ba màu đã chỉnh vì không đạt độ tương phản WCAG AA 4.5:1 (xem từng dòng).
// - Chỉ chế độ sáng và tiếng Việt (BRD v4 mục 2).

export const colors = {
  // Thương hiệu
  primary: '#0F7B4F',        // --g; chữ trắng trên nền này đạt 5.29:1
  primaryPressed: '#0B6340',
  primarySoft: '#E8F5EE',    // --g2; nền thẻ được chọn, tag; chữ primary trên nền này 4.72:1

  // Chữ
  text: '#14231C',           // --ink; 16.3:1 trên nền trắng
  textMuted: '#5F6D66',      // mockup dùng #6B7A72 (4.35:1 trên nền ô nhập, thiếu); đã làm đậm hơn
  textOnPrimary: '#FFFFFF',

  // Nền và viền
  surface: '#FFFFFF',
  surfaceMuted: '#F4F6F5',   // --bg; nền segmented control
  surfaceInput: '#FAFBFA',   // nền ô nhập
  border: '#E6EBE8',         // --line; chỉ dùng làm viền, không dùng làm chữ

  // Trạng thái
  accent: '#F5A623',         // --acc; chỉ làm nền hoặc thanh tiến độ, không dùng cho chữ (2.0:1)
  warningSoft: '#FFF3DC',    // nền tag cảnh báo (bảo trì, Pending)
  warningText: '#8A5A00',    // mockup dùng #B97800 (3.3:1, thiếu); bản này đạt 5.4:1
  warningCard: '#FFFAF0',    // nền thẻ "sân đổi giờ"
  danger: '#C0392B',         // 5.4:1 trên nền trắng

  // Web Admin và Portal
  sidebarBg: '#14231C',
  sidebarText: '#CCEEEE',
} as const;

// Màu tag theo trạng thái nghiệp vụ (BRD v4 mục 4). Không dùng màu làm tín hiệu duy nhất:
// tag luôn có chữ.
// Khoá trùng giá trị enum của hợp đồng API (`FlightStatus`, `CourseRequestStatus` trong
// docs/api/openapi.yaml), nên client tra thẳng `statusTag.flight[flight.status]`.
export const statusTag = {
  flight: {
    draft: { bg: colors.surfaceMuted, fg: colors.textMuted, label: 'Nháp' },
    recruiting: { bg: colors.surfaceMuted, fg: colors.text, label: 'Đang tuyển' },
    ready: { bg: colors.primarySoft, fg: colors.primary, label: 'Đủ người' },
    confirmed: { bg: colors.primary, fg: colors.textOnPrimary, label: 'Sân đã xác nhận' },
    completed: { bg: colors.surfaceMuted, fg: colors.textMuted, label: 'Đã chơi' },
    cancelled: { bg: '#FBEAEA', fg: colors.danger, label: 'Đã hủy' },
  },
  courseRequest: {
    pending: { bg: colors.warningSoft, fg: colors.warningText, label: 'Chờ sân xác nhận' },
    confirmed: { bg: colors.primary, fg: colors.textOnPrimary, label: 'Sân đã xác nhận' },
    rejected: { bg: '#FBEAEA', fg: colors.danger, label: 'Sân từ chối' },
    change_requested: { bg: colors.warningSoft, fg: colors.warningText, label: 'Sân đề xuất giờ khác' },
    cancelled: { bg: colors.surfaceMuted, fg: colors.textMuted, label: 'Đã hủy yêu cầu' },
  },
} as const;

export type FlightStatusKey = keyof typeof statusTag.flight;
export type CourseRequestStatusKey = keyof typeof statusTag.courseRequest;

export const radius = {
  tag: 8,
  input: 12,
  segment: 12,
  segmentItem: 10,
  button: 14,
  card: 16,     // PRD mục 10: thẻ bo tròn 16px
  hero: 18,
  webCard: 12,
  pill: 999,    // chip
} as const;

export const spacing = {
  xs: 4,
  sm: 8,
  md: 12,       // khoảng cách giữa các khối trong màn
  lg: 16,       // lề ngang màn hình
  xl: 24,
  xxl: 32,
} as const;

// Font: Inter (mockup) có đủ dấu tiếng Việt; Be Vietnam Pro là phương án thay thế.
// Mobile: @expo-google-fonts/inter. Web: next/font/google với subsets ['latin', 'vietnamese'].
export const fontFamily = {
  regular: 'Inter_400Regular',
  medium: 'Inter_500Medium',
  semibold: 'Inter_600SemiBold',
  bold: 'Inter_700Bold',
} as const;

// Cỡ chữ cho màn hình thật. Mockup: tiêu đề 20, chữ thường 13, phụ 12, tag 11, tab 10.
export const typography = {
  title: { fontSize: 24, lineHeight: 30, fontFamily: fontFamily.bold },        // .t1
  heading: { fontSize: 18, lineHeight: 24, fontFamily: fontFamily.semibold },  // tiêu đề khối
  body: { fontSize: 16, lineHeight: 22, fontFamily: fontFamily.regular },      // chữ thường trong thẻ
  bodyStrong: { fontSize: 16, lineHeight: 22, fontFamily: fontFamily.semibold },
  caption: { fontSize: 14, lineHeight: 20, fontFamily: fontFamily.regular },   // .t2, chữ phụ
  button: { fontSize: 16, lineHeight: 20, fontFamily: fontFamily.semibold },
  tag: { fontSize: 12, lineHeight: 16, fontFamily: fontFamily.semibold },
  tabLabel: { fontSize: 12, lineHeight: 14, fontFamily: fontFamily.medium },   // mockup 10px, quá nhỏ
} as const;

export const size = {
  buttonHeight: 52,   // nút chính ở đáy màn, tầm ngón cái
  inputHeight: 48,
  tabBarHeight: 64,
  avatar: 36,
  hitSlopMin: 44,     // vùng chạm tối thiểu
} as const;
