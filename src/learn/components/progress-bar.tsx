import { StyleSheet, View } from 'react-native';

import { useTheme } from '../theme';

type Props = { done: number; total: number };

/** One segment per step, so the length of the lesson is visible too. */
export function ProgressBar({ done, total }: Props) {
  const theme = useTheme();
  return (
    <View
      accessible
      accessibilityRole="progressbar"
      accessibilityLabel="Lesson progress"
      accessibilityValue={{ min: 0, max: total, now: done, text: `${done} of ${total} steps` }}
      style={styles.bar}
    >
      {Array.from({ length: total }, (_, index) => (
        <View
          key={index}
          style={[styles.segment, { backgroundColor: index < done ? theme.accent : theme.border }]}
        />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  bar: { flexDirection: 'row', gap: 4 },
  segment: { flex: 1, height: 4, borderRadius: 2 },
});
