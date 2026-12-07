import { Pressable, StyleSheet, Text, View } from 'react-native';

import { colors, font, space } from '../theme';
import { formatPaise } from '../utils/money';

function todayLabel() {
  return new Date().toLocaleDateString(undefined, {
    weekday: 'long',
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
  signingIn: boolean; // the anonymous sign-in hasn't completed yet
  onOpenStats: () => void;
};

export function ExpenseHeader({ totalPaise, count, backupFailing, signingIn, onOpenStats }: Props) {
  const total = formatPaise(totalPaise);

  return (
    <View style={styles.header}>
      <View style={styles.topRow}>
        <Text style={styles.date}>{todayLabel()}</Text>
        <Pressable
          onPress={onOpenStats}
          style={({ pressed }) => [styles.statsButton, pressed && styles.statsButtonPressed]}
          accessibilityRole="button"
          accessibilityLabel="Open spending stats"
        >
          <Text style={styles.statsText}>Stats ›</Text>
        </Pressable>
      </View>

      <Text style={styles.label}>Today&apos;s spending</Text>
      {/* One line that shrinks for large amounts instead of wrapping. */}
      <Text
        style={styles.total}
        numberOfLines={1}
        adjustsFontSizeToFit
        accessibilityLabel={`Today's spending, ${total}, ${countLabel(count)}`}
      >
        {total}
      </Text>
      <Text style={styles.count}>{countLabel(count)}</Text>

      {backupFailing || signingIn ? (
        <View
          style={[styles.status, backupFailing && styles.statusFailing]}
          accessibilityRole={backupFailing ? 'alert' : undefined}
          accessibilityLiveRegion="polite"
        >
          <View style={[styles.dot, { backgroundColor: backupFailing ? colors.danger : colors.muted }]} />
          <Text style={[styles.statusText, backupFailing && styles.statusTextFailing]}>
            {backupFailing ? 'Backup paused · saved on this device' : 'Setting up backup…'}
          </Text>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  header: { marginBottom: space.xxl },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: space.lg,
  },
  date: {
    color: colors.muted,
    fontSize: 14,
    fontFamily: font.semibold,
    textTransform: 'uppercase',
    letterSpacing: 0.6,
  },
  // A real tap target (at least 40 dp tall) rather than bare text.
  statsButton: {
    minHeight: 40,
    justifyContent: 'center',
    paddingHorizontal: space.lg,
    borderRadius: 20,
    backgroundColor: colors.accentSoft,
  },
  statsButtonPressed: { opacity: 0.7 },
  statsText: { color: colors.accent, fontSize: 15, fontFamily: font.semibold },
  label: { fontSize: 16, lineHeight: 22, fontFamily: font.regular, color: colors.muted },
  total: {
    fontSize: 44,
    lineHeight: 52,
    includeFontPadding: false, // Android adds extra space around the glyphs otherwise
    fontFamily: font.bold,
    color: colors.text,
    marginTop: space.xs,
    fontVariant: ['tabular-nums'],
  },
  count: {
    color: colors.muted,
    fontSize: 15,
    lineHeight: 20,
    fontFamily: font.regular,
    marginTop: space.xs,
  },
  status: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: space.sm,
    marginTop: space.md,
    paddingVertical: space.sm - 2,
    paddingHorizontal: space.md,
    borderRadius: 14,
    backgroundColor: colors.card,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.border,
  },
  statusFailing: { borderColor: colors.danger },
  dot: { width: 8, height: 8, borderRadius: 4 },
  statusText: { color: colors.muted, fontSize: 14, fontFamily: font.regular },
  statusTextFailing: { color: colors.danger },
});
