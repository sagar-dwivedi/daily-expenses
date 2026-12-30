import { Pressable, StyleSheet, Text, View } from 'react-native';

import { useTheme } from '../theme';
import { font, radius } from '../../theme';

type Props = {
  leading?: string;
  title: string;
  detail?: string;
  /** Short state shown at the end of the row, such as "2/5". */
  trailing?: string;
  /** Draws attention to the row to open next. */
  highlighted?: boolean;
  disabled?: boolean;
  /** The ends of a rounded group of rows. */
  first?: boolean;
  last?: boolean;
  role?: 'button' | 'link';
  accessibilityLabel?: string;
  onPress: () => void;
};

/** One row of a rounded group. It opens something, and shades while pressed. */
export function ListRow({
  leading,
  title,
  detail,
  trailing,
  highlighted = false,
  disabled = false,
  first = false,
  last = false,
  role = 'button',
  accessibilityLabel,
  onPress,
}: Props) {
  const theme = useTheme();
  return (
    <Pressable
      accessibilityRole={role}
      accessibilityLabel={accessibilityLabel}
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        styles.row,
        first && styles.first,
        last && styles.last,
        { backgroundColor: pressed ? theme.track : theme.surface },
      ]}
    >
      {!first && <View style={[styles.divider, { backgroundColor: theme.border }]} />}
      {leading !== undefined && (
        <Text style={[styles.leading, { color: disabled ? theme.muted : theme.accent }]}>{leading}</Text>
      )}
      <View style={styles.body}>
        <Text
          style={[
            styles.title,
            highlighted && styles.highlighted,
            { color: disabled ? theme.muted : theme.text },
          ]}
        >
          {title}
        </Text>
        {detail && <Text style={[styles.detail, { color: theme.muted }]}>{detail}</Text>}
      </View>
      {trailing && (
        <Text style={[styles.trailing, { color: disabled ? theme.muted : theme.accent }]}>{trailing}</Text>
      )}
      {!disabled && role === 'button' && (
        <Text accessible={false} style={[styles.chevron, { color: theme.muted }]}>
          ›
        </Text>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: {
    minHeight: 52,
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: 14,
    marginHorizontal: 20,
    paddingHorizontal: 16,
    paddingVertical: 13,
  },
  first: { borderTopLeftRadius: radius.card, borderTopRightRadius: radius.card },
  last: { borderBottomLeftRadius: radius.card, borderBottomRightRadius: radius.card },
  // Starts at the text, as iOS does.
  divider: { position: 'absolute', top: 0, left: 54, right: 0, height: StyleSheet.hairlineWidth },
  leading: {
    width: 24,
    fontSize: 16,
    lineHeight: 24,
    fontFamily: font.semibold,
    fontVariant: ['tabular-nums'],
  },
  body: { flex: 1, gap: 2 },
  title: { fontFamily: font.regular, fontSize: 17, lineHeight: 24 },
  highlighted: { fontFamily: font.semibold },
  detail: { fontFamily: font.regular, fontSize: 15, lineHeight: 21 },
  trailing: { fontSize: 15, lineHeight: 24, fontFamily: font.semibold, fontVariant: ['tabular-nums'] },
  chevron: { fontFamily: font.regular, fontSize: 22, lineHeight: 24 },
});
