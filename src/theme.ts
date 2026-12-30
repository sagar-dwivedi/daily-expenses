import { useColorScheme } from 'react-native';

// iOS system colours, light and dark, following the phone's setting. Where Apple's own value is too
// faint for small text it is nudged until theme.test.ts passes: every text pair meets WCAG AA,
// secondary text AAA, and input outlines the 3:1 asked of a control's visible edge.
// Colour carries meaning only: the accent marks actions and the selection; red and green show spending
// up or down, always with a +/− sign.
const light = {
  background: '#F2F2F7', // the grouped page
  card: '#FFFFFF', // the rounded groups on it
  elevated: '#E5E5EA', // controls and fields
  text: '#000000',
  muted: '#4E4E54',
  border: '#C6C6C8', // dividers: decorative, so deliberately quiet
  outline: '#77777C', // the edge of an input, which must be seen to find the field
  accent: '#0062CC', // tinted text and icons
  accentFill: '#0071ED', // behind onAccent
  accentPressed: '#0058BA',
  accentSoft: '#E3EEFF', // a faint accent wash for avatars
  disabled: '#E5E5EA',
  danger: '#CE0014',
  dangerFill: '#D70015',
  success: '#1F7534',
  onAccent: '#FFFFFF',
  thumb: '#FFFFFF', // the raised part of a segmented control
  glass: 'rgba(255, 255, 255, 0.6)',
  glassEdge: 'rgba(255, 255, 255, 0.9)',
  glassSelected: 'rgba(0, 0, 0, 0.08)',
};

export type Colors = typeof light;

const dark: Colors = {
  background: '#000000',
  card: '#1C1C1E',
  elevated: '#2C2C2E',
  text: '#FFFFFF',
  muted: '#AEAEB2',
  border: '#38383A',
  outline: '#7C7C80',
  accent: '#409CFF',
  accentFill: '#0071ED',
  accentPressed: '#0058BA',
  accentSoft: '#0A2A4D',
  disabled: '#2C2C2E',
  danger: '#FF6961',
  dangerFill: '#D70015',
  success: '#30DB5B',
  onAccent: '#FFFFFF',
  thumb: '#636366',
  glass: 'rgba(28, 28, 30, 0.55)',
  glassEdge: 'rgba(255, 255, 255, 0.16)',
  glassSelected: 'rgba(255, 255, 255, 0.14)',
};

export const palettes = { light, dark };

export function useIsDark() {
  return useColorScheme() === 'dark';
}

export function useColors() {
  return useIsDark() ? dark : light;
}

// A stylesheet that follows the system setting: `const useStyles = themed((colors) =>
// StyleSheet.create({ ... }))`, then `const styles = useStyles()` in the component. Both are built once.
export function themed<T>(make: (colors: Colors) => T) {
  const sheets = { light: make(light), dark: make(dark) };
  return function useStyles() {
    return useIsDark() ? sheets.dark : sheets.light;
  };
}

// Subset to Latin, the rupee sign and the punctuation the app draws (about 55 KB each instead of 340 KB),
// keeping the tabular-number feature. Text in other scripts falls back to the system font.
export const font = {
  regular: 'Inter_400Regular',
  semibold: 'Inter_600SemiBold',
  // Inter's own cut for large sizes: tighter spacing and finer details, drawn for 20 px and up.
  displayRegular: 'InterDisplay_400Regular',
  displaySemibold: 'InterDisplay_600SemiBold',
};

// iOS's text sizes and line heights, by purpose instead of by number, with Inter spaced a little tighter
// to sit like San Francisco. `reading` is body text with room for paragraphs. Spread one into a style:
// `{ ...type.body, color: colors.muted }`. Line heights are fixed so rows line up.
export const type = {
  display: { fontFamily: font.displayRegular, fontSize: 52, lineHeight: 58, letterSpacing: -0.5 },
  title: { fontFamily: font.displaySemibold, fontSize: 28, lineHeight: 34, letterSpacing: -0.2 },
  largeTitle: { fontFamily: font.displaySemibold, fontSize: 34, lineHeight: 41, letterSpacing: -0.4 },
  title2: { fontFamily: font.displaySemibold, fontSize: 22, lineHeight: 28, letterSpacing: -0.2 },
  title3: { fontFamily: font.displaySemibold, fontSize: 20, lineHeight: 25, letterSpacing: -0.2 },
  headline: { fontFamily: font.semibold, fontSize: 17, lineHeight: 22, letterSpacing: -0.3 },
  body: { fontFamily: font.regular, fontSize: 17, lineHeight: 22, letterSpacing: -0.3 },
  reading: { fontFamily: font.regular, fontSize: 17, lineHeight: 26, letterSpacing: -0.3 },
  small: { fontFamily: font.regular, fontSize: 15, lineHeight: 20, letterSpacing: -0.2 },
  label: { fontFamily: font.semibold, fontSize: 15, lineHeight: 20, letterSpacing: -0.2 },
  caption: { fontFamily: font.regular, fontSize: 13, lineHeight: 18 },
} as const;

// The space between content and the screen edges: iOS uses 16 on phones this wide.
export const GUTTER = 16;

// 4-pt spacing scale, so gaps between and inside sections stay consistent.
export const space = { xs: 4, sm: 8, md: 12, lg: 16, xl: 20, xxl: 24 };

// Corner radii: small details, cards and sheets, controls (buttons, inputs, tabs), and full pills.
export const radius = { sm: 8, card: 26, control: 14, pill: 999 };

// One motion language. Anything that moves uses a spring with no bounce (damping ratio 1), so it eases
// to rest instead of stopping on a fixed curve; anything that appears or leaves fades quickly.
// Reanimated skips both when the system's reduce-motion setting is on.
export const motion = { duration: 350, dampingRatio: 1, fade: 180 } as const;

// Smallest tappable size (dp).
export const HIT = 48;
