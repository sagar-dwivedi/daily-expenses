import { StyleSheet, View } from 'react-native';

import type { Badge } from '../game/engine';
import { colors } from '../theme';
import { badgeStyle } from './badgeStyle';
import { Icon } from './Icon';

const SIZE = 52;

// Round medal: tinted when earned, a muted lock while locked. Decorative; the row carries the label.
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
      <Icon name={badge.earned ? icon : 'lock'} size={SIZE / 2} color={badge.earned ? tint : colors.muted} />
    </View>
  );
}

const styles = StyleSheet.create({
  medal: {
    width: SIZE,
    height: SIZE,
    borderRadius: SIZE / 2,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
