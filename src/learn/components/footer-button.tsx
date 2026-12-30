import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useTheme } from '../theme';
import { font, radius } from '../../theme';

type Props = {
  label: string;
  /** Less prominent, for when the reader has something to do on the page first. */
  quiet?: boolean;
  onPress: () => void;
};

/** The screen's main action, fixed above the system navigation bar. */
export function FooterButton({ label, quiet = false, onPress }: Props) {
  const theme = useTheme();
  const insets = useSafeAreaInsets();

  return (
    <View style={[styles.footer, { paddingBottom: insets.bottom + 12 }]}>
      <Pressable
        accessibilityRole="button"
        onPress={onPress}
        style={({ pressed }) => [
          styles.button,
          quiet ? { backgroundColor: theme.track } : { backgroundColor: theme.accentFill },
          pressed && styles.pressed,
        ]}
      >
        <Text style={[styles.label, { color: quiet ? theme.accent : theme.onAccent }]}>{label}</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  footer: { paddingHorizontal: 20, paddingTop: 12 },
  button: {
    minHeight: 50,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 20,
    borderRadius: radius.pill,
  },
  pressed: { opacity: 0.7 },
  label: { fontSize: 17, fontFamily: font.semibold },
});
