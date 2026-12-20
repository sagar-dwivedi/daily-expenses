import { useEffect } from 'react';
import { Pressable, StyleSheet, Text } from 'react-native';
import Animated, { FadeInDown, FadeOutDown } from 'react-native-reanimated';

import { colors, motion, radius, space, type } from '../theme';
import type { Change } from '../hooks/useExpenses';
import { formatPaise } from '../utils/money';

// Long enough to notice and reach Undo, short enough not to linger.
const UNDO_WINDOW_MS = 5000;

type Props = {
  change: Change | null;
  onUndo: () => void;
  // Must be stable (useCallback): the timer restarts whenever it changes.
  onExpire: () => void;
};

export function UndoBar({ change, onUndo, onExpire }: Props) {
  useEffect(() => {
    if (!change) return;
    const timer = setTimeout(onExpire, UNDO_WINDOW_MS);
    return () => clearTimeout(timer);
  }, [change, onExpire]);

  if (!change) return null;
  const { expense } = change;

  return (
    <Animated.View
      entering={FadeInDown.springify(motion.duration).dampingRatio(motion.dampingRatio)}
      exiting={FadeOutDown.duration(motion.fade)}
      style={styles.bar}
      accessibilityLiveRegion="polite"
    >
      <Text style={styles.message} numberOfLines={1}>
        {change.kind === 'delete' ? 'Deleted' : 'Moved'} {formatPaise(expense.amountPaise)}
        {expense.description ? ` · ${expense.description}` : ''}
        {change.kind === 'move' ? ' to yesterday' : ''}
      </Text>
      <Pressable onPress={onUndo} accessibilityRole="button" style={styles.undoButton}>
        <Text style={styles.undo}>Undo</Text>
      </Pressable>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  bar: {
    // Floats over the bottom of its parent (the list area), which ends above the keyboard and the
    // system bars, so the bar is never hidden behind either.
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: space.lg,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: colors.elevated,
    borderRadius: radius.control,
    paddingVertical: space.xs,
    paddingLeft: space.lg,
    paddingRight: space.sm,
  },
  message: { ...type.body, flex: 1, marginRight: space.md, color: colors.text },
  // The tap target is the whole padded area (48 dp tall), not just the word: there are only
  // five seconds to hit it.
  undoButton: { paddingVertical: space.md, paddingHorizontal: space.md },
  undo: { ...type.label, color: colors.accent },
});
