import { Image, Pressable, StyleSheet, Text, View } from 'react-native';

import { HIT, radius, space, type, themed, useColors } from '../theme';

const receipt = require('../../assets/receipt.png');

// iOS's empty list: an icon, a title and a line on what to do, with an optional Add button below.
export function EmptyState({ title, body, onAdd }: { title: string; body: string; onAdd?: () => void }) {
  const styles = useStyles();
  const colors = useColors();
  return (
    <View style={styles.empty}>
      <Image source={receipt} style={styles.icon} tintColor={colors.muted} />
      <Text style={styles.title}>{title}</Text>
      <Text style={styles.body}>{body}</Text>
      {onAdd ? (
        <Pressable onPress={onAdd} style={styles.button} accessibilityRole="button">
          <Text style={styles.buttonText}>Add an expense</Text>
        </Pressable>
      ) : null}
    </View>
  );
}

const useStyles = themed((colors) =>
  StyleSheet.create({
    empty: { alignItems: 'center', paddingVertical: 48, paddingHorizontal: space.xxl },
    icon: { width: 52, height: 52, marginBottom: space.md },
    title: { ...type.title3, color: colors.text },
    body: { ...type.small, color: colors.muted, marginTop: space.xs, textAlign: 'center' },
    button: {
      marginTop: space.lg,
      minHeight: HIT,
      justifyContent: 'center',
      backgroundColor: colors.accentFill,
      borderRadius: radius.pill,
      paddingHorizontal: space.xl,
    },
    buttonText: { ...type.label, color: colors.onAccent },
  }),
);
