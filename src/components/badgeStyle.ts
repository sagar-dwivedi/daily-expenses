import { colors, tints } from '../theme';
import type { BadgeId } from '../game/engine';
import type { IconName } from './iconPaths';

// How each badge (by engine id) looks. Kept out of the engine so a recolour never touches game logic;
// a typo in an icon name, or a badge with no style, is a compile error here.
export const badgeStyle: Record<BadgeId, { icon: IconName; tint: string }> = {
  first: { icon: 'sprout', tint: tints.green },
  logs10: { icon: 'bullseye-arrow', tint: colors.accent },
  logs50: { icon: 'book-open-variant', tint: tints.blue },
  streak3: { icon: 'fire', tint: colors.streak },
  streak7: { icon: 'lightning-bolt', tint: tints.yellow },
  streak30: { icon: 'crown', tint: tints.amber },
  days30: { icon: 'calendar-check', tint: tints.violet },
  level5: { icon: 'star-circle', tint: tints.pink },
};
