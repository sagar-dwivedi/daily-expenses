import { StyleSheet, View } from 'react-native';

import { useTheme } from '../theme';

type Props = { done: number; total: number };

export function ProgressBar({ done, total }: Props) {
  const theme = useTheme();
  return (
    <View
      accessible
      accessibilityRole="progressbar"
      accessibilityLabel="Lesson progress"
      accessibilityValue={{ min: 0, max: total, now: done, text: `${done} of ${total} steps` }}
      style={[styles.bar, { backgroundColor: theme.border }]}
    >
      <View style={[styles.fill, { backgroundColor: theme.accent, width: `${(done / total) * 100}%` }]} />
    </View>
  );
}

const styles = StyleSheet.create({
  bar: { height: 4, borderRadius: 2, overflow: 'hidden' },
  fill: { height: 4, borderRadius: 2 },
});
