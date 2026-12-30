import { StyleSheet, Text, View } from 'react-native';

import { radius, space, type, themed } from '../theme';
import { formatPaise } from '../utils/money';

// Below ₹100 a percentage is noise (₹1 to ₹3 would read as +200%), so only the
// rupee difference is shown for small amounts.
const PERCENT_FLOOR_PAISE = 10000;

const NO_BASELINE = 'Nothing to compare yet';

type Props = {
  title: string; // "Today" or "This week"
  subtitle: string; // the dates the current figure covers, e.g. "7–9 Dec" (read aloud, not shown)
  current: number;
  previous: number | null; // null when there is no earlier spending to compare with
  baseline: string; // what it is compared with, e.g. "last week"
  baselineSpan: string; // the dates of that period, e.g. "2 Dec"
};

// A headline total with its change against an earlier period. Spending up is red,
// spending down is green: lower spending is the good direction here. Every line is a
// single line, so the two cards side by side always have the same height.
export function CompareCard({ title, subtitle, current, previous, baseline, baselineSpan }: Props) {
  const styles = useStyles();
  const change = previous === null ? null : describeChange(current, previous);

  return (
    <View
      style={styles.card}
      accessible
      accessibilityLabel={`${title}, ${subtitle}: ${formatPaise(current)}. ${change ? `${change.text}, compared with ${baseline}, ${baselineSpan}` : NO_BASELINE}`}
    >
      <Text style={styles.label} numberOfLines={1}>
        {title}
      </Text>
      <Text style={styles.value} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.7}>
        {formatPaise(current)}
      </Text>
      {change ? (
        <Text
          style={[styles.change, styles[change.tone]]}
          numberOfLines={1}
          adjustsFontSizeToFit
          minimumFontScale={0.8}
        >
          {change.text}
        </Text>
      ) : null}
      <Text style={styles.note} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.8}>
        {/* Dates only: "vs last week · 30 Nov – 5 Dec" is too long to share a size with its neighbour.
            The spoken label above still says which period it is. */}
        {change ? `vs ${baselineSpan}` : NO_BASELINE}
      </Text>
    </View>
  );
}

type Tone = 'up' | 'down' | 'neutral';

function describeChange(current: number, previous: number): { text: string; tone: Tone } {
  if (current === 0 && previous === 0) return { text: 'No spending', tone: 'neutral' };

  const diff = current - previous;
  if (diff === 0) return { text: 'Same', tone: 'neutral' };

  const sign = diff > 0 ? '+' : '−';
  const tone: Tone = diff > 0 ? 'up' : 'down';
  const amount = `${sign}${formatPaise(Math.abs(diff))}`;

  if (previous < PERCENT_FLOOR_PAISE) return { text: amount, tone };
  const pct = Math.round((Math.abs(diff) / previous) * 100);
  return { text: `${amount} (${sign}${pct}%)`, tone };
}

const useStyles = themed((colors) =>
  StyleSheet.create({
    // A flat surface; every line is a single line, so the two cards side by side match in height.
    card: {
      flex: 1,
      backgroundColor: colors.card,
      borderRadius: radius.card,
      paddingVertical: space.md,
      paddingHorizontal: space.lg,
    },
    label: { ...type.caption, color: colors.muted },
    value: { ...type.title, color: colors.text, fontVariant: ['tabular-nums'], includeFontPadding: false },
    change: { ...type.label },
    up: { color: colors.danger },
    down: { color: colors.success },
    neutral: { color: colors.muted },
    note: { ...type.caption, color: colors.muted },
  }),
);
