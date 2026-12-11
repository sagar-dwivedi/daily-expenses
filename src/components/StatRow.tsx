import { StyleSheet, Text, View } from 'react-native';

import { colors, font, space, type } from '../theme';

// One figure on a hairline-divided list: what it is and a note on the left, the value on the right.
export function StatRow({ label, value, note }: { label: string; value: string; note: string }) {
  return (
    <View style={styles.row} accessible accessibilityLabel={`${label}: ${value}, ${note}`}>
      <View style={styles.text}>
        <Text style={styles.label} numberOfLines={1}>
          {label}
        </Text>
        <Text style={styles.note} numberOfLines={1}>
          {note}
        </Text>
      </View>
      <Text style={styles.value} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.7}>
        {value}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.md,
    paddingVertical: space.md,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.border,
  },
  text: { flex: 1 },
  label: { ...type.body, color: colors.text },
  note: { ...type.caption, color: colors.muted },
  value: { ...type.body, fontFamily: font.semibold, color: colors.text, fontVariant: ['tabular-nums'] },
});
