import { StyleSheet, Text, View } from 'react-native';

import { colors, font } from '../theme';
import { formatPaise } from '../utils/money';

function todayLabel() {
  return new Date().toLocaleDateString(undefined, {
    weekday: 'long',
    day: 'numeric',
    month: 'short',
  });
}

type Props = {
  totalPaise: number;
  count: number;
  backupFailing: boolean; // the last backup attempt failed
  signingIn: boolean; // the anonymous sign-in hasn't completed yet
};

export function ExpenseHeader({ totalPaise, count, backupFailing, signingIn }: Props) {
  return (
    <View style={styles.header}>
      <Text style={styles.dateLabel}>{todayLabel()}</Text>
      <Text style={styles.title}>Today&apos;s spending</Text>
      <Text style={styles.total}>{formatPaise(totalPaise)}</Text>
      <Text style={styles.count}>{count === 1 ? '1 expense' : `${count} expenses`}</Text>
      {backupFailing ? (
        <Text style={styles.backupFailing}>Backup paused. Changes are saved on this device.</Text>
      ) : signingIn ? (
        <Text style={styles.backupNote}>Setting up backup…</Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  header: { marginBottom: 20 },
  dateLabel: {
    color: colors.muted,
    fontSize: 15,
    fontFamily: font.regular,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  title: { fontSize: 20, fontFamily: font.semibold, color: colors.text, marginTop: 4 },
  total: {
    fontSize: 40,
    fontFamily: font.bold,
    color: colors.text,
    marginTop: 4,
    fontVariant: ['tabular-nums'],
  },
  count: { color: colors.muted, marginTop: 2, fontFamily: font.regular },
  backupFailing: { color: colors.danger, marginTop: 8, fontSize: 14, fontFamily: font.regular },
  backupNote: { color: colors.muted, marginTop: 8, fontSize: 14, fontFamily: font.regular },
});
