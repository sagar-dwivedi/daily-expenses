import { useEffect } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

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
  const insets = useSafeAreaInsets();

  useEffect(() => {
    if (!expense) return;
    const timer = setTimeout(onExpire, UNDO_WINDOW_MS);
    return () => clearTimeout(timer);
  }, [expense, onExpire]);

  if (!expense) return null;

  return (
    <View style={[styles.bar, { bottom: insets.bottom + 16 }]} accessibilityLiveRegion="polite">
      <Text style={styles.message} numberOfLines={1}>
        Deleted {formatPaise(expense.amountPaise)}
        {expense.description ? ` · ${expense.description}` : ''}
      </Text>
      <Pressable onPress={onUndo} accessibilityRole="button" hitSlop={10}>
        <Text style={styles.undo}>Undo</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  bar: {
    position: 'absolute',
    left: 20,
    right: 20,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: colors.elevated,
    borderRadius: radius.control,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.border,
    paddingVertical: 14,
    paddingHorizontal: space.lg,
  },
  message: {
    flex: 1,
    marginRight: space.md,
    fontSize: 16,
    fontFamily: font.regular,
    color: colors.text,
  },
  undo: { fontSize: 16, fontFamily: font.semibold, color: colors.accent },
});
