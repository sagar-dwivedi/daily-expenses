import { StyleSheet, View } from 'react-native';

import { colors } from '../theme';

// Horizontal progress track; `value` is 0..1.
export function ProgressBar({ value, height }: { value: number; height: number }) {
  const radius = height / 2;
  return (
    <View style={[styles.track, { height, borderRadius: radius }]}>
      <View
        style={{
          width: `${Math.min(1, Math.max(0, value)) * 100}%`,
          height,
          borderRadius: radius,
          backgroundColor: colors.accent,
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  track: { backgroundColor: colors.elevated, overflow: 'hidden' },
});
