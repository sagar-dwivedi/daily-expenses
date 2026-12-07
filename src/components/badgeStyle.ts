import { colors } from '../theme';
import type { IconName } from './iconPaths';

// How each badge (by engine id) looks. Kept out of the engine so a recolour never touches game logic;
// a typo in an icon name is a compile error here.
export const badgeStyle: Record<string, { icon: IconName; tint: string }> = {
  first: { icon: 'sprout', tint: '#86EFAC' },
  logs10: { icon: 'bullseye-arrow', tint: colors.accent },
  logs50: { icon: 'book-open-variant', tint: '#93C5FD' },
  streak3: { icon: 'fire', tint: colors.streak },
  streak7: { icon: 'lightning-bolt', tint: '#FDE047' },
  streak30: { icon: 'crown', tint: '#FBBF24' },
  days30: { icon: 'calendar-check', tint: '#C4B5FD' },
  level5: { icon: 'star-circle', tint: '#F9A8D4' },
};
