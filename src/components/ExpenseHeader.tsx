import { Pressable, StyleSheet, Text, View } from 'react-native';

import { colors, HIT, radius, space, type } from '../theme';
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

  // The cents sit quietly beside the rupees, so the figure that matters reads first.
  const dot = total.lastIndexOf('.');

  return (
    <View style={styles.header}>
      <View style={styles.topRow}>
        <Text style={styles.date} numberOfLines={1}>
          {todayLabel()}
          {count > 0 ? ` · ${countLabel(count)}` : ''}
        </Text>
        {chip ? (
          <Pressable
            onPress={onOpenAccount}
            hitSlop={(HIT - CHIP) / 2}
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
            hitSlop={(HIT - AVATAR) / 2}
            style={({ pressed }) => [styles.avatar, pressed && styles.pressed]}
            accessibilityRole="button"
            accessibilityLabel="Open account"
          >
            <Text style={styles.avatarText}>{(accountInitial ?? '·').toUpperCase()}</Text>
          </Pressable>
        ) : null}
        <Pressable
          onPress={onOpenStats}
          style={({ pressed }) => [styles.link, pressed && styles.pressed]}
          accessibilityRole="button"
          accessibilityLabel="Open spending stats"
        >
          <Text style={styles.linkText}>Stats</Text>
        </Pressable>
      </View>

      {/* One line that shrinks for large amounts instead of wrapping. */}
      <Text
        style={styles.total}
        numberOfLines={1}
        adjustsFontSizeToFit
        minimumFontScale={0.5}
        accessibilityLabel={`Today's spending, ${total}, ${countLabel(count)}`}
      >
        {total.slice(0, dot)}
        <Text style={styles.cents}>{total.slice(dot)}</Text>
      </Text>
    </View>
  );
}

const AVATAR = 36;
const CHIP = 36;

const styles = StyleSheet.create({
  // No bottom margin: the level bar below is a 48 dp target, and its own spare height is the gap.
  header: {},
  topRow: { flexDirection: 'row', alignItems: 'center', gap: space.sm, minHeight: HIT },
  date: { ...type.label, flex: 1, color: colors.muted },
  chip: {
    minHeight: CHIP,
    justifyContent: 'center',
    paddingHorizontal: space.md,
    borderRadius: radius.pill,
    backgroundColor: colors.elevated,
  },
  chipFailing: { backgroundColor: 'transparent', borderWidth: 1, borderColor: colors.danger },
  chipText: { ...type.label, color: colors.text },
  chipTextFailing: { color: colors.danger },
  avatar: {
    width: AVATAR,
    height: AVATAR,
    borderRadius: AVATAR / 2,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.elevated,
  },
  avatarText: { ...type.label, color: colors.text },
  // A plain text link, not a button shape: navigation stays quiet next to the total.
  // A full-size target (not just the word), with the text's right edge still lining up with the page.
  link: {
    minHeight: HIT,
    minWidth: HIT,
    justifyContent: 'center',
    alignItems: 'flex-end',
    paddingLeft: space.md,
  },
  linkText: { ...type.label, color: colors.accent },
  pressed: { opacity: 0.6 },
  total: {
    ...type.display,
    includeFontPadding: false, // Android adds extra space around the glyphs otherwise
    color: colors.text,
    fontVariant: ['tabular-nums'],
  },
  cents: { color: colors.muted },
});
