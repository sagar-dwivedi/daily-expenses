import { Pressable, StyleSheet, Text, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';

import { useTheme } from '../theme';
import { GUTTER, font, radius, type } from '../../theme';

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
      {!first && (
        <View
          style={[
            styles.divider,
            leading !== undefined && styles.dividerInset,
            { backgroundColor: theme.border },
          ]}
        />
      )}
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
      {!disabled && (
        <Svg width={12} height={12} viewBox="0 0 12 12">
          <Path
            // An arrow out of the app for a link, otherwise a chevron.
            d={role === 'link' ? 'M2 10 L10 2 M3.5 2 H10 V8.5' : 'M4.5 1 L9.5 6 L4.5 11'}
            stroke={theme.muted}
            strokeWidth={1.8}
            strokeLinecap="round"
            strokeLinejoin="round"
            fill="none"
          />
        </Svg>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: {
    minHeight: 52,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    marginHorizontal: GUTTER,
    paddingHorizontal: 16,
    paddingVertical: 13,
  },
  first: { borderTopLeftRadius: radius.card, borderTopRightRadius: radius.card },
  last: { borderBottomLeftRadius: radius.card, borderBottomRightRadius: radius.card },
  // Starts at the text, as iOS does.
  divider: { position: 'absolute', top: 0, left: 16, right: 0, height: StyleSheet.hairlineWidth },
  dividerInset: { left: 54 },
  leading: {
    width: 24,
    fontSize: 16,
    lineHeight: 24,
    fontFamily: font.semibold,
    fontVariant: ['tabular-nums'],
  },
  body: { flex: 1, gap: 2 },
  title: type.body,
  highlighted: { fontFamily: font.semibold },
  detail: type.small,
  trailing: { ...type.label, lineHeight: 22, fontVariant: ['tabular-nums'] },
});
