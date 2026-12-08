import { Pressable, StyleSheet, Text, View } from 'react-native';

import { colors, font, space } from '../theme';
import { formatPaise } from '../utils/money';

function todayLabel() {
  return new Date().toLocaleDateString(undefined, {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
  });
}

function countLabel(count: number) {
  if (count === 0) return 'No expenses yet';
  return count === 1 ? '1 expense' : `${count} expenses`;
}

type Props = {
  totalPaise: number;
  count: number;
  backupFailing: boolean; // the last backup attempt failed
  signedIn?: boolean; // undefined while the stored session is still being read
  accountInitial?: string; // first letter of the signed-in email, shown on the account button
  onOpenStats: () => void;
  onOpenAccount: () => void;
};

export function ExpenseHeader({
  totalPaise,
  count,
  backupFailing,
  signedIn,
  accountInitial,
  onOpenStats,
  onOpenAccount,
}: Props) {
  const total = formatPaise(totalPaise);
  // Backup state only earns space when it needs action: the last backup failed, or not signed in.
  const chip = backupFailing
    ? { text: 'Backup paused', label: 'Backup paused, open account', failing: true }
    : signedIn === false
      ? { text: 'Sign in', label: 'Not backed up, sign in', failing: false }
      : null;

  return (
    <View style={styles.header}>
      <View style={styles.topRow}>
        <Text style={styles.date} numberOfLines={1}>
          {todayLabel()} · {countLabel(count)}
        </Text>
        {chip ? (
          <Pressable
            onPress={onOpenAccount}
            style={({ pressed }) => [
              styles.chip,
              chip.failing && styles.chipFailing,
              pressed && styles.pressed,
            ]}
            accessibilityRole="button"
            accessibilityLabel={chip.label}
          >
            <Text style={[styles.chipText, chip.failing && styles.chipTextFailing]}>{chip.text}</Text>
          </Pressable>
        ) : signedIn ? (
          // Signed in and healthy: a quiet initial that opens the account (status, sign out).
          <Pressable
            onPress={onOpenAccount}
            style={({ pressed }) => [styles.avatar, pressed && styles.pressed]}
            accessibilityRole="button"
            accessibilityLabel="Open account"
          >
            <Text style={styles.avatarText}>{(accountInitial ?? '·').toUpperCase()}</Text>
          </Pressable>
        ) : null}
        <Pressable
          onPress={onOpenStats}
          style={({ pressed }) => [styles.chip, styles.statsChip, pressed && styles.pressed]}
          accessibilityRole="button"
          accessibilityLabel="Open spending stats"
        >
          <Text style={styles.statsText}>Stats ›</Text>
        </Pressable>
      </View>

      {/* One line that shrinks for large amounts instead of wrapping. */}
      <Text
        style={styles.total}
        numberOfLines={1}
        adjustsFontSizeToFit
        accessibilityLabel={`Today's spending, ${total}, ${countLabel(count)}`}
      >
        {total}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  header: { marginBottom: space.sm },
  topRow: { flexDirection: 'row', alignItems: 'center', gap: space.sm },
  date: {
    flex: 1,
    color: colors.muted,
    fontSize: 13,
    fontFamily: font.semibold,
    textTransform: 'uppercase',
    letterSpacing: 0.6,
  },
  // Real tap targets (40 dp tall) rather than bare text.
  chip: {
    minHeight: 40,
    justifyContent: 'center',
    paddingHorizontal: space.lg,
    borderRadius: 20,
    backgroundColor: colors.elevated,
  },
  chipFailing: { backgroundColor: colors.card, borderWidth: 1, borderColor: colors.danger },
  chipText: { color: colors.text, fontSize: 14, fontFamily: font.semibold },
  chipTextFailing: { color: colors.danger },
  avatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.elevated,
  },
  avatarText: { color: colors.text, fontSize: 15, fontFamily: font.semibold },
  statsChip: { backgroundColor: colors.accentSoft },
  pressed: { opacity: 0.7 },
  statsText: { color: colors.accent, fontSize: 15, fontFamily: font.semibold },
  total: {
    fontSize: 44,
    lineHeight: 52,
    includeFontPadding: false, // Android adds extra space around the glyphs otherwise
    fontFamily: font.bold,
    color: colors.text,
    fontVariant: ['tabular-nums'],
  },
});
