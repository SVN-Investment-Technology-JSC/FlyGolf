// FlyGolf design tokens: taken from golf_app_mockup.html, adjusted for the MVP (BRD v4)
// Shared by apps/web (Next.js, Tailwind) and the Flutter app (`pnpm tokens:dart` generates `lib/theme/tokens.g.dart`, 0006).
//
// Notes:
// - The phone frame in the mockup is 290px wide, real screens are about 375–393pt,
//   so font sizes and spacing are scaled by about 1.25 from the mockup.
// - Three colors were adjusted because they failed WCAG AA 4.5:1 contrast (see each line).
// - Light mode and Vietnamese only (BRD v4 section 2).

export const colors = {
  // Brand
  primary: '#0F7B4F',        // --g; white text on this background reaches 5.29:1
  primaryPressed: '#0B6340',
  primarySoft: '#E8F5EE',    // --g2; selected card and tag background; primary text on it is 4.72:1

  // Text
  text: '#14231C',           // --ink; 16.3:1 on white
  textMuted: '#5F6D66',      // mockup uses #6B7A72 (4.35:1 on the input background, too low); darkened
  textOnPrimary: '#FFFFFF',

  // Backgrounds and borders
  surface: '#FFFFFF',
  surfaceMuted: '#F4F6F5',   // --bg; segmented control background
  surfaceInput: '#FAFBFA',   // input background
  border: '#E6EBE8',         // --line; borders only, never text

  // Status
  accent: '#F5A623',         // --acc; backgrounds or progress bars only, never text (2.0:1)
  warningSoft: '#FFF3DC',    // warning tag background (maintenance, Pending)
  warningText: '#8A5A00',    // mockup uses #B97800 (3.3:1, too low); this one reaches 5.4:1
  warningCard: '#FFFAF0',    // background of the "course changed the time" card
  danger: '#C0392B',         // 5.4:1 on white

  // Web Admin and Portal
  sidebarBg: '#14231C',
  sidebarText: '#CCEEEE',
} as const;

// Tag colors by business status (BRD v4 section 4). Color is never the only signal:
// tags always have text; the text lives in each app's language files (`statusTag.flight.<status>`), not here (0005).
// Keys match the enum values of the API contract (`FlightStatus`, `CourseRequestStatus`, `CourseOperatingStatus` in
// docs/api/openapi.yaml), so clients look up `statusTag.flight[flight.status]` directly.
export const statusTag = {
  flight: {
    draft: { bg: colors.surfaceMuted, fg: colors.textMuted },
    recruiting: { bg: colors.surfaceMuted, fg: colors.text },
    ready: { bg: colors.primarySoft, fg: colors.primary },
    confirmed: { bg: colors.primary, fg: colors.textOnPrimary },
    completed: { bg: colors.surfaceMuted, fg: colors.textMuted },
    cancelled: { bg: '#FBEAEA', fg: colors.danger },
  },
  courseRequest: {
    pending: { bg: colors.warningSoft, fg: colors.warningText },
    confirmed: { bg: colors.primary, fg: colors.textOnPrimary },
    rejected: { bg: '#FBEAEA', fg: colors.danger },
    change_requested: { bg: colors.warningSoft, fg: colors.warningText },
    cancelled: { bg: colors.surfaceMuted, fg: colors.textMuted },
  },
  // Course operating status (`CourseOperatingStatus`, FR-13).
  course: {
    active: { bg: colors.primarySoft, fg: colors.primary },
    limited: { bg: colors.warningSoft, fg: colors.warningText },
    closed: { bg: '#FBEAEA', fg: colors.danger },
  },
} as const;

export type FlightStatusKey = keyof typeof statusTag.flight;
export type CourseRequestStatusKey = keyof typeof statusTag.courseRequest;
export type CourseStatusKey = keyof typeof statusTag.course;

export const radius = {
  tag: 8,
  input: 12,
  segment: 12,
  segmentItem: 10,
  button: 14,
  card: 16,     // PRD section 10: cards have 16px rounded corners
  hero: 18,
  webCard: 12,
  pill: 999,    // chip
} as const;

export const spacing = {
  xs: 4,
  sm: 8,
  md: 12,       // spacing between blocks on a screen
  lg: 16,       // horizontal screen margin
  xl: 24,
  xxl: 32,
} as const;

// Font: Inter (mockup) has full Vietnamese diacritics; Be Vietnam Pro is the fallback option.
// Mobile: Inter is bundled in the app, weights by the names below. Web: next/font/google with subsets ['latin', 'vietnamese'].
export const fontFamily = {
  regular: 'Inter_400Regular',
  medium: 'Inter_500Medium',
  semibold: 'Inter_600SemiBold',
  bold: 'Inter_700Bold',
} as const;

// Font sizes for real screens. Mockup: title 20, body 13, secondary 12, tag 11, tab 10.
export const typography = {
  title: { fontSize: 24, lineHeight: 30, fontFamily: fontFamily.bold },        // .t1
  heading: { fontSize: 18, lineHeight: 24, fontFamily: fontFamily.semibold },  // block heading
  body: { fontSize: 16, lineHeight: 22, fontFamily: fontFamily.regular },      // body text in cards
  bodyStrong: { fontSize: 16, lineHeight: 22, fontFamily: fontFamily.semibold },
  caption: { fontSize: 14, lineHeight: 20, fontFamily: fontFamily.regular },   // .t2, secondary text
  button: { fontSize: 16, lineHeight: 20, fontFamily: fontFamily.semibold },
  tag: { fontSize: 12, lineHeight: 16, fontFamily: fontFamily.semibold },
  tabLabel: { fontSize: 12, lineHeight: 14, fontFamily: fontFamily.medium },   // mockup 10px, too small
} as const;

export const size = {
  buttonHeight: 52,   // primary button at the bottom of the screen, within thumb reach
  inputHeight: 48,
  tabBarHeight: 64,
  avatar: 36,
  hitSlopMin: 44,     // minimum touch target
} as const;
