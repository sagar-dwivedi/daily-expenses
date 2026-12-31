import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import Animated, { Keyframe } from 'react-native-reanimated';

import { HIT, radius, space, type, themed } from '../theme';

// An iOS alert settles into place from slightly too large; the Modal does the fading.
const settle = new Keyframe({
  from: { transform: [{ scale: 1.12 }] },
  to: { transform: [{ scale: 1 }] },
}).duration(220);

// A themed stand-in for Alert.alert, which is the system dialog and can't follow our design.
export function ConfirmDialog({
  visible,
  title,
  message,
  confirmLabel,
  onConfirm,
  onCancel,
}: {
  visible: boolean;
  title: string;
  message: string;
  confirmLabel: string;
  onConfirm: () => void;
  onCancel: () => void;
}) {
  const styles = useStyles();
  return (
    <Modal visible={visible} transparent animationType="fade" statusBarTranslucent onRequestClose={onCancel}>
      <Pressable style={styles.scrim} onPress={onCancel} accessible={false}>
        <Animated.View entering={settle} style={styles.frame}>
          {/* Swallows taps so touching the dialog itself doesn't dismiss it. */}
          <Pressable style={styles.dialog} accessible={false}>
            <Text style={styles.title} accessibilityRole="header">
              {title}
            </Text>
            <Text style={styles.message}>{message}</Text>
            <View style={styles.actions}>
              <Pressable
                style={({ pressed }) => [styles.button, pressed && styles.buttonPressed]}
                onPress={onCancel}
                accessibilityRole="button"
              >
                <Text style={styles.cancelText}>Cancel</Text>
              </Pressable>
              <Pressable
                style={({ pressed }) => [styles.button, pressed && styles.buttonPressed]}
                onPress={onConfirm}
                accessibilityRole="button"
              >
                <Text style={styles.confirmText}>{confirmLabel}</Text>
              </Pressable>
            </View>
          </Pressable>
        </Animated.View>
      </Pressable>
    </Modal>
  );
}

const useStyles = themed((colors) =>
  StyleSheet.create({
    scrim: {
      flex: 1,
      backgroundColor: 'rgba(0,0,0,0.4)',
      justifyContent: 'center',
      paddingHorizontal: space.xl,
    },
    frame: { width: '100%', maxWidth: 340, alignSelf: 'center' },
    dialog: {
      backgroundColor: colors.card,
      borderRadius: 32,
      borderWidth: 1,
      borderColor: colors.glassEdge, // in dark, sets it apart from the cards behind
      padding: space.xl,
      gap: space.sm,
    },
    title: { ...type.headline, color: colors.text },
    message: { ...type.body, color: colors.muted },
    actions: { flexDirection: 'row', gap: space.md, marginTop: space.lg },
    button: {
      flex: 1,
      minHeight: HIT,
      borderRadius: radius.pill,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: colors.elevated,
    },
    buttonPressed: { backgroundColor: colors.border },
    cancelText: { ...type.headline, color: colors.text },
    // Red as on the row that opens it, on the same grey as Cancel, so neither choice is pushed.
    confirmText: { ...type.headline, color: colors.danger },
  }),
);
