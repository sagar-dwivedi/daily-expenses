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
};

// Subset to Latin, the rupee sign and the punctuation the app draws (about 55 KB each instead of 340 KB),
// keeping the tabular-number feature. Text in other scripts falls back to the system font.
export const font = {
  regular: 'Inter_400Regular',
  semibold: 'Inter_600SemiBold',
  // Inter's own cut for large sizes: tighter spacing and finer details, drawn for 20 px and up.
  displayRegular: 'InterDisplay_400Regular',
  displaySemibold: 'InterDisplay_600SemiBold',
};

// Seven text roles, so sizes are chosen by purpose instead of by number. Spread one into a style:
// `{ ...type.body, color: colors.muted }`. Line heights are fixed so rows line up.
export const type = {
  display: { fontFamily: font.displayRegular, fontSize: 52, lineHeight: 58, letterSpacing: -0.5 },
  title: { fontFamily: font.displaySemibold, fontSize: 28, lineHeight: 34, letterSpacing: -0.2 },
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

// One motion language. Anything that moves uses a spring with no bounce (damping ratio 1), so it eases
// to rest instead of stopping on a fixed curve; anything that appears or leaves fades quickly.
// Reanimated skips both when the system's reduce-motion setting is on.
export const motion = { duration: 350, dampingRatio: 1, fade: 180 } as const;

// Smallest tappable size (dp).
export const HIT = 48;
