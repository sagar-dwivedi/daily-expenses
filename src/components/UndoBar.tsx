import { useEffect } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { colors, font, radius, space } from '../theme';
import type { Expense } from '../types/expense';
import { formatPaise } from '../utils/money';

// Long enough to notice and reach Undo, short enough not to linger.
const UNDO_WINDOW_MS = 5000;

type Props = {
  expense: Expense | null;
  onUndo: () => void;
  // Must be stable (useCallback): the timer restarts whenever it changes.
  onExpire: () => void;
};

export function UndoBar({ expense, onUndo, onExpire }: Props) {
  useEffect(() => {
    if (!expense) return;
    const timer = setTimeout(onExpire, UNDO_WINDOW_MS);
    return () => clearTimeout(timer);
  }, [expense, onExpire]);

  if (!expense) return null;

  return (
    <View style={styles.bar} accessibilityLiveRegion="polite">
      <Text style={styles.message} numberOfLines={1}>
        Deleted {formatPaise(expense.amountPaise)}
        {expense.description ? ` · ${expense.description}` : ''}
      </Text>
      <Pressable onPress={onUndo} accessibilityRole="button" style={styles.undoButton}>
        <Text style={styles.undo}>Undo</Text>
      </Pressable>
    </View>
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
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.border,
    paddingVertical: space.xs,
    paddingLeft: space.lg,
    paddingRight: space.sm,
  },
  message: {
    flex: 1,
    marginRight: space.md,
    fontSize: 16,
    fontFamily: font.regular,
    color: colors.text,
  },
  // The tap target is the whole padded area (44 dp tall), not just the word: there are only
  // five seconds to hit it.
  undoButton: { paddingVertical: space.md, paddingHorizontal: space.md },
  undo: { fontSize: 16, fontFamily: font.semibold, color: colors.accent },
});
