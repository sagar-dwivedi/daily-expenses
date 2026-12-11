import { router } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { colors, HIT, space, type } from '../theme';

// Back button on the left, centred title: shared by the secondary screens.
export function ScreenHeader({ title }: { title: string }) {
  return (
    <View style={styles.bar}>
      <Pressable
        onPress={() => router.back()}
        accessibilityRole="button"
        accessibilityLabel="Back"
        style={styles.backButton}
      >
        <Text style={styles.back}>‹ Back</Text>
      </Pressable>
      <Text style={styles.title} accessibilityRole="header">
        {title}
      </Text>
      <View style={styles.spacer} />
    </View>
  );
}

const styles = StyleSheet.create({
  bar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    minHeight: HIT,
    marginBottom: space.md,
  },
  backButton: { width: 72, minHeight: HIT, justifyContent: 'center' },
  back: { ...type.label, color: colors.accent },
  title: { ...type.headline, color: colors.text },
  spacer: { width: 72 },
});
