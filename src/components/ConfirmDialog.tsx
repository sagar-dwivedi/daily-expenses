import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';

import { font, HIT, radius, space, type, themed } from '../theme';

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
        {/* Swallows taps so touching the dialog itself doesn't dismiss it. */}
        <Pressable style={styles.dialog} accessible={false}>
          <Text style={styles.title} accessibilityRole="header">
            {title}
          </Text>
          <Text style={styles.message}>{message}</Text>
          <View style={styles.actions}>
            <Pressable
              style={({ pressed }) => [styles.button, styles.cancel, pressed && styles.cancelPressed]}
              onPress={onCancel}
              accessibilityRole="button"
            >
              <Text style={styles.cancelText}>Cancel</Text>
            </Pressable>
            <Pressable
              style={({ pressed }) => [styles.button, styles.confirm, pressed && styles.confirmPressed]}
              onPress={onConfirm}
              accessibilityRole="button"
            >
              <Text style={styles.confirmText}>{confirmLabel}</Text>
            </Pressable>
          </View>
        </Pressable>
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
    dialog: {
      width: '100%',
      maxWidth: 340,
      alignSelf: 'center',
      backgroundColor: colors.card,
      borderRadius: 32,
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
    },
    cancel: { backgroundColor: colors.elevated },
    cancelPressed: { backgroundColor: colors.border },
    cancelText: { ...type.body, fontFamily: font.semibold, color: colors.text },
    // Neutral, not red: nothing confirmed here loses data.
    confirm: { backgroundColor: colors.accentFill },
    confirmPressed: { opacity: 0.85 },
    confirmText: { ...type.body, fontFamily: font.semibold, color: colors.onAccent },
  }),
);
