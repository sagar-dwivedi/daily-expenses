import { Pressable, StyleSheet, Text, View } from 'react-native';

import { HIT, radius, space, type, themed } from '../theme';

// Shown when a screen's first load fails, instead of leaving it blank.
export function LoadError({ onRetry }: { onRetry: () => void }) {
  const styles = useStyles();
  return (
    <View style={styles.wrap} accessibilityLiveRegion="polite">
      <Text style={styles.title}>{"Couldn't load your expenses"}</Text>
      <Text style={styles.body}>They are still saved on this device.</Text>
      <Pressable
        onPress={onRetry}
        style={({ pressed }) => [styles.button, pressed && styles.pressed]}
        accessibilityRole="button"
      >
        <Text style={styles.buttonText}>Try again</Text>
      </Pressable>
    </View>
  );
}

const useStyles = themed((colors) =>
  StyleSheet.create({
    wrap: { alignItems: 'center', paddingVertical: 48, paddingHorizontal: space.xxl },
    title: { ...type.headline, color: colors.text, textAlign: 'center' },
    body: { ...type.body, color: colors.muted, marginTop: space.xs, textAlign: 'center' },
    button: {
      marginTop: space.lg,
      minHeight: HIT,
      justifyContent: 'center',
      backgroundColor: colors.accentFill,
      borderRadius: radius.pill,
      paddingHorizontal: space.xl,
    },
    pressed: { backgroundColor: colors.accentPressed },
    buttonText: { ...type.label, color: colors.onAccent },
  }),
);
