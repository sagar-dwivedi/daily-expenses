import { StyleSheet, Text, View } from 'react-native';

import { space, type, themed } from '../theme';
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

// A total with its change against an earlier period, as one row of a grouped list. Spending up is red,
// spending down is green: lower spending is the good direction here.
export function CompareRow({ title, subtitle, current, previous, baseline, baselineSpan }: Props) {
  const styles = useStyles();
  const change = previous === null ? null : describeChange(current, previous);

  return (
    <View
      style={styles.row}
      accessible
      accessibilityLabel={`${title}, ${subtitle}: ${formatPaise(current)}. ${change ? `${change.text}, compared with ${baseline}, ${baselineSpan}` : NO_BASELINE}`}
    >
      <View style={styles.text}>
        <Text style={styles.label} numberOfLines={2}>
          {title}
        </Text>
        <Text style={styles.note} numberOfLines={2}>
          {change ? `vs ${baselineSpan}` : NO_BASELINE}
        </Text>
      </View>
      <View style={styles.figures}>
        <Text style={styles.value} numberOfLines={1}>
          {formatPaise(current)}
        </Text>
        {change ? (
          <Text style={[styles.change, styles[change.tone]]} numberOfLines={1}>
            {change.text}
          </Text>
        ) : null}
      </View>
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
    row: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: space.md,
      paddingVertical: space.md,
      paddingRight: space.lg,
      // As in StatRow: the group clips its top edge, which hides the divider above the first row.
      marginTop: -StyleSheet.hairlineWidth,
      borderTopWidth: StyleSheet.hairlineWidth,
      borderTopColor: colors.border,
    },
    text: { flex: 1 },
    figures: { alignItems: 'flex-end' },
    label: { ...type.body, color: colors.text },
    value: { ...type.headline, color: colors.text, fontVariant: ['tabular-nums'] },
    change: { ...type.caption, fontVariant: ['tabular-nums'] },
    up: { color: colors.danger },
    down: { color: colors.success },
    neutral: { color: colors.muted },
    note: { ...type.caption, color: colors.muted },
  }),
);
