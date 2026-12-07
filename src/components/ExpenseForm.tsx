import { useRef, useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, type TextInputInstance, View } from 'react-native';

import { Observe } from '../observe';
import { colors, font, space } from '../theme';
import { parseRupeesToPaise } from '../utils/money';

type Props = {
  onAdd: (amountPaise: number, description: string) => Promise<void>;
};

export function ExpenseForm({ onAdd }: Props) {
  const [amount, setAmount] = useState('');
  const [description, setDescription] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const amountRef = useRef<TextInputInstance>(null);
  const descriptionRef = useRef<TextInputInstance>(null);

  const canSave = amount.trim().length > 0 && !saving;

  async function handleAdd() {
    const paise = parseRupeesToPaise(amount);
    if (paise === null) {
      setError('Enter an amount greater than zero, like 150 or 150.50');
      return;
    }
    setSaving(true);
    try {
      await onAdd(paise, description.trim());
      setAmount('');
      setDescription('');
      setError(null);
      // Keep the keyboard up and return to the amount, so several expenses can be logged in a row.
      amountRef.current?.focus();
    } catch (e) {
      Observe.reportError(e);
      setError(e instanceof Error ? e.message : 'Could not save expense');
    } finally {
      setSaving(false);
    }
  }

  return (
    <View style={styles.card}>
      <View style={styles.amountRow}>
        <Text style={styles.currency}>₹</Text>
        <TextInput
          ref={amountRef}
          style={styles.amountInput}
          placeholder="0.00"
          placeholderTextColor={colors.muted}
          keyboardType="decimal-pad"
          value={amount}
          onChangeText={(text) => {
            setAmount(text);
            if (error) setError(null);
          }}
          returnKeyType="next"
          submitBehavior="submit"
          onSubmitEditing={() => descriptionRef.current?.focus()}
        />
      </View>
      <TextInput
        ref={descriptionRef}
        style={styles.descriptionInput}
        placeholder="What was it for? (optional)"
        placeholderTextColor={colors.muted}
        value={description}
        onChangeText={setDescription}
        returnKeyType="done"
        onSubmitEditing={handleAdd}
      />
      {error ? <Text style={styles.error}>{error}</Text> : null}
      <Pressable
        onPress={handleAdd}
        disabled={!canSave}
        style={({ pressed }) => [
          styles.button,
          !canSave && styles.buttonDisabled,
          pressed && canSave && styles.buttonPressed,
        ]}
        accessibilityRole="button"
        accessibilityState={{ disabled: !canSave }}
      >
        <Text style={[styles.buttonText, !canSave && styles.buttonTextDisabled]}>
          {saving ? 'Saving…' : 'Add expense'}
        </Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.card,
    borderRadius: 20,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.border,
    padding: space.xl,
    gap: space.md,
  },
  amountRow: { flexDirection: 'row', alignItems: 'center' },
  currency: {
    fontSize: 28,
    fontFamily: font.semibold,
    color: colors.muted,
    marginRight: 6,
  },
  amountInput: {
    flex: 1,
    fontSize: 28,
    fontFamily: font.semibold,
    color: colors.text,
    paddingVertical: 4,
    fontVariant: ['tabular-nums'],
  },
  descriptionInput: {
    fontSize: 16,
    fontFamily: font.regular,
    color: colors.text,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.border,
    paddingTop: space.md,
  },
  error: { color: colors.danger, fontSize: 15, fontFamily: font.regular },
  button: {
    backgroundColor: colors.accent,
    borderRadius: 12,
    paddingVertical: 14,
    marginTop: space.xs, // 16 dp from the field above: the primary action gets a little more air
    alignItems: 'center',
  },
  buttonPressed: { backgroundColor: colors.accentPressed },
  buttonDisabled: { backgroundColor: colors.disabled },
  // The dark on-accent label is unreadable on the grey disabled background.
  buttonTextDisabled: { color: colors.muted },
  buttonText: { color: colors.onAccent, fontSize: 16, fontFamily: font.semibold },
});
