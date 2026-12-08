import { StyleSheet, Text, View } from 'react-native';

import { colors, font } from '../theme';
import { formatPaise } from '../utils/money';
import { cardStyles } from './StatTile';

// Below ₹100 a percentage is noise (₹1 to ₹3 would read as +200%), so only the
// rupee difference is shown for small amounts.
const PERCENT_FLOOR_PAISE = 10000;

type Props = {
  title: string; // "Today" or "This week"
  subtitle: string; // the dates the current figure covers, e.g. "7–9 Dec" (read aloud, not shown)
  current: number;
  previous: number;
  baseline: string; // what it is compared with, e.g. "last week"
  baselineSpan: string; // the dates of that period, e.g. "2 Dec"
};

// A headline total with its change against an earlier period. Spending up is red,
// spending down is teal: lower spending is the good direction here. Every line is a
// single line, so the two cards side by side always have the same height.
export function CompareCard({ title, subtitle, current, previous, baseline, baselineSpan }: Props) {
  const { text, tone } = describeChange(current, previous);

  return (
    <View
      style={cardStyles.card}
      accessible
      accessibilityLabel={`${title}, ${subtitle}: ${formatPaise(current)}. ${text}, compared with ${baseline}, ${baselineSpan}`}
    >
      <Text style={cardStyles.label} numberOfLines={1}>
        {title}
      </Text>
      <View style={styles.valueBox}>
        <Text
          style={[cardStyles.value, styles.value]}
          numberOfLines={1}
          adjustsFontSizeToFit
          minimumFontScale={0.7}
        >
          {formatPaise(current)}
        </Text>
      </View>
      <Text
        style={[styles.change, toneStyle[tone]]}
        numberOfLines={1}
        adjustsFontSizeToFit
        minimumFontScale={0.8}
      >
        {text}
      </Text>
      <Text style={cardStyles.note} numberOfLines={1}>
        vs {baseline}
      </Text>
      <Text style={cardStyles.note} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.8}>
        {baselineSpan}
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

const toneStyle = {
  up: { color: colors.danger },
  down: { color: colors.accent },
  neutral: { color: colors.muted },
};

const styles = StyleSheet.create({
  valueBox: { height: 34, justifyContent: 'center' },
  value: { fontSize: 26, lineHeight: 32 },
  change: { fontFamily: font.semibold, fontSize: 13, lineHeight: 18 },
});
