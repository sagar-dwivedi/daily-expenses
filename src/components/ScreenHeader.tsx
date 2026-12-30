import { router } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { HIT, radius, space, type, themed } from '../theme';

// Back button on the left, centred title: for screens opened over the tabs.
export function ScreenHeader({ title }: { title: string }) {
  const styles = useStyles();
  return (
    <View style={styles.bar}>
      <Pressable
        onPress={() => router.back()}
        accessibilityRole="button"
        accessibilityLabel="Back"
        style={({ pressed }) => [styles.backButton, pressed && styles.pressed]}
      >
        <Text style={styles.back}>‹</Text>
      </Pressable>
      <Text style={styles.title} accessibilityRole="header" numberOfLines={1}>
        {title}
      </Text>
      <View style={styles.spacer} />
    </View>
  );
}

// The title at the top of a tab. No back button: the tab bar is the way out.
export function TabHeader({ title }: { title: string }) {
  const styles = useStyles();
  return (
    <Text style={styles.tabTitle} accessibilityRole="header">
      {title}
    </Text>
  );
}

const useStyles = themed((colors) =>
  StyleSheet.create({
    bar: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      minHeight: HIT,
      marginBottom: space.md,
    },
    backButton: {
      width: HIT,
      height: HIT,
      borderRadius: radius.pill,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: colors.card,
    },
    pressed: { opacity: 0.6 },
    // The glyph sits low and to the right in its box; the offsets centre it in the circle.
    back: {
      ...type.largeTitle,
      color: colors.text,
      includeFontPadding: false,
      marginTop: -6,
      marginRight: 3,
    },
    title: { ...type.headline, flex: 1, textAlign: 'center', color: colors.text, marginHorizontal: space.md },
    spacer: { width: HIT },
    tabTitle: { ...type.largeTitle, color: colors.text, marginBottom: space.lg },
  }),
);
