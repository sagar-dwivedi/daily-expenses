// Dark, low-glare palette: near-black surfaces, one restrained accent.
// Surfaces step up in lightness: background < card < elevated. Each step is only slightly lighter,
// so `border` carries the edge (1.5:1 against a card) and text stays at 6:1 or better everywhere.
export const colors = {
  background: '#09090B',
  card: '#14151A',
  elevated: '#20212A',
  text: '#F4F4F5',
  muted: '#A1A1AA',
  border: '#34353F',
  accent: '#5EEAD4',
  accentPressed: '#2DD4BF',
  accentSoft: '#13282A',
  disabled: '#2B2C35',
  danger: '#FB7185',
  onAccent: '#04201D',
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

// 4-pt spacing scale, so gaps between and inside sections stay consistent.
export const space = { xs: 4, sm: 8, md: 12, lg: 16, xl: 20, xxl: 24 };

// Corner radii: cards (matching the stats cards) and controls (buttons, inputs, segmented tabs).
export const radius = { card: 20, control: 14 };
