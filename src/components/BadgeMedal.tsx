import { StyleSheet, View } from 'react-native';

import type { Badge } from '../game/engine';
import { colors } from '../theme';
import { badgeStyle } from './badgeStyle';
import { Icon } from './Icon';

const SIZE = 52;

// Round medal: tinted when earned; while locked it shows the same icon dimmed, so the goal is visible
// before it is reached. Decorative; the row carries the label.
export function BadgeMedal({ badge }: { badge: Badge }) {
  const { icon, tint } = badgeStyle[badge.id];
  return (
    <View
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={[
        styles.medal,
        badge.earned
          ? { backgroundColor: `${tint}22`, borderColor: tint }
          : { backgroundColor: colors.elevated, borderColor: colors.border },
      ]}
    >
      <View style={!badge.earned && styles.locked}>
        <Icon name={icon} size={SIZE / 2} color={badge.earned ? tint : colors.muted} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  locked: { opacity: 0.45 },
  medal: {
    width: SIZE,
    height: SIZE,
    borderRadius: SIZE / 2,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
