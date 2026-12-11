import { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';

import { colors } from '../theme';

// Horizontal progress track; `value` is 0..1. The fill glides to a new value instead of jumping,
// and Reanimated skips the glide when the system's reduce-motion setting is on.
export function ProgressBar({ value, height }: { value: number; height: number }) {
  const radius = height / 2;
  const target = Math.min(1, Math.max(0, value));
  const fill = useSharedValue(target);
  useEffect(() => {
    fill.value = withTiming(target, { duration: 350 });
  }, [fill, target]);
  const fillStyle = useAnimatedStyle(() => ({ width: `${fill.value * 100}%` }));

  return (
    <View style={[styles.track, { height, borderRadius: radius }]}>
      <Animated.View style={[{ height, borderRadius: radius, backgroundColor: colors.accent }, fillStyle]} />
    </View>
  );
}

const styles = StyleSheet.create({
  track: { backgroundColor: colors.elevated, overflow: 'hidden' },
});
