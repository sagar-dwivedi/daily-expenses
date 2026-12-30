import { Platform } from 'react-native';

import { palettes, useIsDark, type Colors } from '../theme';

// The lesson screens' colour roles, drawn from the app's palette.
const roles = (colors: Colors, correctTint: string, wrongTint: string) => ({
  surface: colors.card,
  border: colors.border,
  text: colors.text,
  muted: colors.muted,
  accent: colors.accent,
  accentFill: colors.accentFill,
  onAccent: colors.onAccent,
  track: colors.elevated,
  correct: colors.success,
  correctTint,
  wrong: colors.danger,
  wrongTint,
});

export const themes = {
  light: roles(palettes.light, '#E3F5E8', '#FDE9EA'),
  dark: roles(palettes.dark, '#12291A', '#331A1A'),
};

export function useTheme() {
  return useIsDark() ? themes.dark : themes.light;
}

export const mono = Platform.select({ ios: 'Menlo', default: 'monospace' });
