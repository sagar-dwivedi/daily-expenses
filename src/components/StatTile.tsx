import { StyleSheet, Text, View } from 'react-native';

import { colors, font, radius, space } from '../theme';

// Card look shared by StatTile and CompareCard, so every card on the stats page reads the same:
// 13 dp labels and notes, a bold value, and a fixed line height for each, so cards side by side
// line up whatever their text.
export const cardStyles = StyleSheet.create({
  card: {
    flex: 1,
    backgroundColor: colors.card,
    borderColor: colors.border,
    borderWidth: 1,
    borderRadius: radius.card,
    paddingVertical: space.md,
    paddingHorizontal: space.lg,
  },
  label: { fontFamily: font.semibold, fontSize: 13, lineHeight: 18, color: colors.muted },
  note: { fontFamily: font.regular, fontSize: 13, lineHeight: 18, color: colors.muted },
  value: {
    fontFamily: font.bold,
    color: colors.text,
    fontVariant: ['tabular-nums'],
    includeFontPadding: false,
  },
});

// The small stat card: label, one-line value, one-line note.
export function StatTile({ label, value, note }: { label: string; value: string; note: string }) {
  return (
    <View style={cardStyles.card} accessible accessibilityLabel={`${label}: ${value}, ${note}`}>
      <Text style={cardStyles.label} numberOfLines={1}>
        {label}
      </Text>
      <View style={styles.valueBox}>
        <Text
          style={[cardStyles.value, styles.value]}
          numberOfLines={1}
          adjustsFontSizeToFit
          minimumFontScale={0.7}
        >
          {value}
        </Text>
      </View>
      <Text style={cardStyles.note} numberOfLines={1}>
        {note}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  valueBox: { height: 28, justifyContent: 'center' },
  value: { fontSize: 20, lineHeight: 26 },
});
