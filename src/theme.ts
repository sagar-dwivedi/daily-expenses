// Minimal dark palette: neutral graphite surfaces and one sharp accent. Colour carries meaning only
// (the accent marks the primary action and the selection; red and green show spending up or down,
// always with a +/− sign). To re-theme, change `accent`, `accentPressed`, `accentSoft` and `onAccent`.
// theme.test.ts checks every text pair against WCAG AA.
export const colors = {
  background: '#0A0A0A',
  card: '#121212',
  elevated: '#1C1C1C',
  text: '#FAFAFA',
  muted: '#8F8F8F',
  border: '#242424',
  accent: '#D4FF3A',
  accentPressed: '#B7E01C',
  accentSoft: '#1B2108', // a faint accent wash for selected states and avatars
  disabled: '#262626',
  danger: '#F87171',
  success: '#4ADE80',
  onAccent: '#10140A',
  streak: '#FB923C',
};

// Pastel tints for badge medals: bright enough to read on a dark surface, each a different hue.
export const tints = {
  green: '#86EFAC',
  blue: '#93C5FD',
  yellow: '#FDE047',
  amber: '#FBBF24',
  violet: '#C4B5FD',
  pink: '#F9A8D4',
};

export const font = {
  regular: 'Inter_400Regular',
  semibold: 'Inter_600SemiBold',
  bold: 'Inter_700Bold',
};

// Seven text roles, so sizes are chosen by purpose instead of by number. Spread one into a style:
// `{ ...type.body, color: colors.muted }`. Line heights are fixed so rows line up.
export const type = {
  display: { fontFamily: font.regular, fontSize: 52, lineHeight: 58, letterSpacing: -1.5 },
  title: { fontFamily: font.semibold, fontSize: 28, lineHeight: 34, letterSpacing: -0.5 },
  headline: { fontFamily: font.semibold, fontSize: 17, lineHeight: 24 },
  body: { fontFamily: font.regular, fontSize: 16, lineHeight: 24 },
  small: { fontFamily: font.regular, fontSize: 14, lineHeight: 20 },
  label: { fontFamily: font.semibold, fontSize: 14, lineHeight: 20 },
  caption: { fontFamily: font.regular, fontSize: 13, lineHeight: 18 },
} as const;

// 4-pt spacing scale, so gaps between and inside sections stay consistent.
export const space = { xs: 4, sm: 8, md: 12, lg: 16, xl: 20, xxl: 24 };

// Corner radii: small details, cards and sheets, controls (buttons, inputs, tabs), and full pills.
export const radius = { sm: 8, card: 20, control: 14, pill: 999 };

// Smallest tappable size (dp).
export const HIT = 48;
