import { useState } from 'react';
import { Keyboard, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';

import { colors, font } from '../theme';
import { parseRupeesToPaise } from '../utils/money';

type Props = {
  onAdd: (amountPaise: number, description: string) => Promise<void>;
};

export function ExpenseForm({ onAdd }: Props) {
  const [amount, setAmount] = useState('');
  const [description, setDescription] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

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
      Keyboard.dismiss();
    } catch (e) {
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
        />
      </View>
      <TextInput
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
        <Text style={styles.buttonText}>{saving ? 'Saving…' : 'Add expense'}</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.card,
    borderRadius: 16,
    padding: 16,
    gap: 12,
    shadowColor: '#000',
    shadowOpacity: 0.06,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 2 },
    elevation: 2,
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
    paddingTop: 12,
  },
  error: { color: colors.danger, fontSize: 14, fontFamily: font.regular },
  button: {
    backgroundColor: colors.accent,
    borderRadius: 12,
    paddingVertical: 14,
    alignItems: 'center',
  },
  buttonPressed: { backgroundColor: colors.accentPressed },
  buttonDisabled: { backgroundColor: colors.disabled },
  buttonText: { color: colors.white, fontSize: 16, fontFamily: font.semibold },
});
