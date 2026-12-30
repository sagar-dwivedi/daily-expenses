import { Pressable, StyleSheet, Text, View } from 'react-native';
import Animated, { FadeInDown, FadeOutUp, LayoutAnimationConfig } from 'react-native-reanimated';

import { HIT, motion, radius, space, type, themed } from '../theme';
import { countLabel, formatPaise } from '../utils/money';

function dateLabel(day: Date) {
  return day.toLocaleDateString(undefined, {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
  });
}

type Props = {
  today: Date;
  totalPaise: number;
  count: number;
  backupFailing: boolean; // the last backup attempt failed
  signedIn?: boolean; // undefined while the stored session is still being read
  accountInitial?: string; // first letter of the signed-in email, shown on the account button
  onOpenAccount: () => void;
};

export function ExpenseHeader({
  today,
  totalPaise,
  count,
  backupFailing,
  signedIn,
  accountInitial,
  onOpenAccount,
}: Props) {
  const styles = useStyles();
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
        <Text style={styles.title} accessibilityRole="header" numberOfLines={1}>
          Today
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
      </View>

      <Text style={styles.date}>{dateLabel(today)}</Text>

      {/* As on iOS, a changed total rolls into place: the old figure leaves upwards as the new one rises. */}
      <LayoutAnimationConfig skipEntering>
        <Animated.View
          key={total}
          entering={FadeInDown.springify(motion.duration).dampingRatio(motion.dampingRatio)}
          exiting={FadeOutUp.duration(motion.fade)}
        >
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
        </Animated.View>
      </LayoutAnimationConfig>
    </View>
  );
}

const AVATAR = 36;
const CHIP = 36;

const useStyles = themed((colors) =>
  StyleSheet.create({
    header: { marginBottom: space.lg },
    // The title sits exactly where the other tabs have theirs, so it holds still as tabs change.
    topRow: { flexDirection: 'row', alignItems: 'center', gap: space.sm },
    title: { ...type.largeTitle, flex: 1, color: colors.text },
    date: { ...type.small, color: colors.muted, marginBottom: space.lg },
    chip: {
      minHeight: CHIP,
      justifyContent: 'center',
      paddingHorizontal: space.md,
      borderRadius: radius.pill,
      backgroundColor: colors.card,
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
      backgroundColor: colors.accentSoft,
    },
    avatarText: { ...type.label, color: colors.accent },
    pressed: { opacity: 0.6 },
    total: {
      ...type.display,
      includeFontPadding: false, // Android adds extra space around the glyphs otherwise
      color: colors.text,
      fontVariant: ['tabular-nums'],
    },
    cents: { color: colors.muted },
  }),
);
