import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Animated, { useAnimatedStyle, withSpring } from 'react-native-reanimated';

import { HIT, motion, radius, space, type, themed } from '../theme';

type Option<T extends string> = { key: T; label: string; accessibilityLabel?: string };

// Equal-width options in one track, with the highlight sliding to the chosen one (instantly when the
// system's reduce-motion setting is on). Full width, so the control lines up with the page edges.
export function SegmentedControl<T extends string>({
  options,
  value,
  onChange,
}: {
  options: Option<T>[];
  value: T;
  onChange: (key: T) => void;
}) {
  const styles = useStyles();
  const [width, setWidth] = useState(0);
  const segment = Math.max(0, (width - 2 * INSET) / options.length);
  const index = Math.max(
    0,
    options.findIndex((o) => o.key === value),
  );
  const slide = useAnimatedStyle(() => ({
    width: segment,
    transform: [{ translateX: withSpring(index * segment, motion) }],
  }));

  return (
    <View
      style={styles.track}
      accessibilityRole="tablist"
      onLayout={(e) => setWidth(e.nativeEvent.layout.width)}
    >
      {width > 0 ? <Animated.View style={[styles.thumb, slide]} /> : null}
      {options.map((o) => {
        const active = o.key === value;
        return (
          <Pressable
            key={o.key}
            onPress={() => onChange(o.key)}
            style={styles.segment}
            accessibilityRole="tab"
            accessibilityLabel={o.accessibilityLabel ?? o.label}
            accessibilityState={{ selected: active }}
          >
            <Text style={[styles.text, active && styles.textActive]}>{o.label}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const INSET = space.xs;

const useStyles = themed((colors) =>
  StyleSheet.create({
    track: {
      flexDirection: 'row',
      padding: INSET,
      backgroundColor: colors.elevated,
      borderRadius: radius.pill,
    },
    thumb: {
      position: 'absolute',
      top: INSET,
      left: INSET,
      bottom: INSET,
      backgroundColor: colors.thumb,
      borderRadius: radius.pill,
    },
    segment: { flex: 1, minHeight: HIT - 2 * INSET, alignItems: 'center', justifyContent: 'center' },
    text: { ...type.label, color: colors.muted },
    textActive: { color: colors.text },
  }),
);
