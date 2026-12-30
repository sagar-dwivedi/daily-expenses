import { useEffect, type RefObject } from 'react';
import { Pressable, StyleSheet, Text, type ViewInstance } from 'react-native';
import Animated, { FadeInDown, FadeOutDown } from 'react-native-reanimated';

import { motion, radius, space, type, themed } from '../theme';
import type { Change } from '../hooks/useExpenses';
import { useTabBarSpace } from '../hooks/useTabBarSpace';
import { formatPaise } from '../utils/money';
import { Glass } from './Glass';

// Long enough to notice and reach Undo, short enough not to linger.
const UNDO_WINDOW_MS = 5000;

type Props = {
  change: Change | null;
  blurTarget: RefObject<ViewInstance | null>; // what the bar floats over
  onUndo: () => void;
  // Must be stable (useCallback): the timer restarts whenever it changes.
  onExpire: () => void;
};

export function UndoBar({ change, blurTarget, onUndo, onExpire }: Props) {
  const styles = useStyles();
  const { clearance } = useTabBarSpace();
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
      style={[styles.bar, { bottom: clearance }]}
      accessibilityLiveRegion="polite"
    >
      <Glass blurTarget={blurTarget} />
      <Text style={styles.message} numberOfLines={1}>
        {/* What happened comes first, so a long note or amount is what gets cut off. */}
        {change.kind === 'delete' ? 'Deleted' : 'Moved to yesterday ·'} {formatPaise(expense.amountPaise)}
        {expense.description ? ` · ${expense.description}` : ''}
      </Text>
      <Pressable onPress={onUndo} accessibilityRole="button" style={styles.undoButton}>
        <Text style={styles.undo}>Undo</Text>
      </Pressable>
    </Animated.View>
  );
}

const useStyles = themed((colors) =>
  StyleSheet.create({
    bar: {
      // Floats over the bottom of its parent (the list area), just above the tab bar.
      position: 'absolute',
      left: 0,
      right: 0,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      borderRadius: radius.pill,
      boxShadow: '0 6px 24px rgba(0, 0, 0, 0.14)',
      paddingVertical: space.xs,
      paddingLeft: space.lg,
      paddingRight: space.sm,
    },
    message: { ...type.body, flex: 1, marginRight: space.md, color: colors.text },
    // The tap target is the whole padded area (48 dp tall), not just the word: there are only
    // five seconds to hit it.
    undoButton: { paddingVertical: space.md, paddingHorizontal: space.md },
    undo: { ...type.label, color: colors.accent },
  }),
);
