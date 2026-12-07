import { StyleSheet, Text, View } from 'react-native';

import { colors, font } from '../theme';
import { formatPaise } from '../utils/money';

// Below ₹100 a percentage is noise (₹1 to ₹3 would read as +200%), so only the
// rupee difference is shown for small amounts.
const PERCENT_FLOOR_PAISE = 10000;

type Props = {
  title: string; // "Today" or "This week so far"
  subtitle: string; // the dates covered by the current figure, e.g. "7–9 Dec"
  current: number;
  previous: number;
  previousLabel: string; // the comparison period, with its dates, e.g. "last week, 2 Dec"
};

// A headline total with its change against an earlier period. Spending up is red,
// spending down is teal: lower spending is the good direction here.
export function CompareCard({ title, subtitle, current, previous, previousLabel }: Props) {
  const { text, tone } = describeChange(current, previous, previousLabel);

  return (
    <View
      style={styles.card}
      accessible
      accessibilityLabel={`${title}, ${subtitle}: ${formatPaise(current)}. ${text}`}
    >
      <Text style={styles.title}>{title}</Text>
      <Text style={styles.subtitle}>{subtitle}</Text>
      <Text style={styles.total}>{formatPaise(current)}</Text>
      <Text style={[styles.change, toneStyle[tone]]}>{text}</Text>
    </View>
  );
}

type Tone = 'up' | 'down' | 'neutral';

function describeChange(
  current: number,
  previous: number,
  previousLabel: string,
): { text: string; tone: Tone } {
  if (current === 0 && previous === 0) return { text: 'No spending in either period', tone: 'neutral' };

  const diff = current - previous;
  if (diff === 0) return { text: `Same as ${previousLabel}`, tone: 'neutral' };

  const sign = diff > 0 ? '+' : '−';
  const tone: Tone = diff > 0 ? 'up' : 'down';
  const amount = `${sign}${formatPaise(Math.abs(diff))}`;

  if (previous < PERCENT_FLOOR_PAISE) {
    return { text: `${amount} vs ${previousLabel}`, tone };
  }
  const pct = Math.round((Math.abs(diff) / previous) * 100);
  return { text: `${amount} (${sign}${pct}%) vs ${previousLabel}`, tone };
}

const toneStyle = {
  up: { color: colors.danger },
  down: { color: colors.accent },
  neutral: { color: colors.muted },
};

const styles = StyleSheet.create({
  card: {
    flex: 1,
    backgroundColor: colors.card,
    borderRadius: 20,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.border,
    padding: 16,
  },
  title: {
    fontSize: 14,
    fontFamily: font.semibold,
    color: colors.muted,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  subtitle: { fontSize: 14, fontFamily: font.regular, color: colors.muted, marginTop: 2 },
  total: {
    fontSize: 22,
    fontFamily: font.bold,
    color: colors.text,
    marginTop: 8,
    fontVariant: ['tabular-nums'],
  },
  change: { fontSize: 14, fontFamily: font.regular, marginTop: 6 },
});
