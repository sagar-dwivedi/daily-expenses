import { useRef, useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, type TextInputInstance, View } from 'react-native';

import { Observe } from '../observe';
import { colors, font, space } from '../theme';
import { parseRupeesToPaise, sanitizeAmountInput } from '../utils/money';

type Props = {
  onAdd: (amountPaise: number, description: string) => Promise<void>;
};

export function ExpenseForm({ onAdd }: Props) {
  const [amount, setAmount] = useState('');
  const [description, setDescription] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [focused, setFocused] = useState(false);
  const amountRef = useRef<TextInputInstance>(null);
  const descriptionRef = useRef<TextInputInstance>(null);

  // The button enables only for an amount that will actually save, so there is no error to show for it.
  const paise = parseRupeesToPaise(amount);
  const canSave = paise !== null && !saving;

  async function handleAdd() {
    if (paise === null || saving) return;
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
      setError('Could not save the expense. Try again.'); // the raw database error means nothing here
    } finally {
      setSaving(false);
    }
  }

  return (
    <View style={[styles.card, focused && styles.cardFocused]}>
      <View style={styles.row}>
        <View style={styles.amountRow}>
          <Text style={[styles.currency, amount.length > 0 && styles.currencyActive]}>₹</Text>
          <TextInput
            ref={amountRef}
            style={styles.amountInput}
            placeholder="0.00"
            placeholderTextColor={colors.muted}
            keyboardType="decimal-pad"
            value={amount}
            onChangeText={(text) => {
              setAmount(sanitizeAmountInput(text));
              if (error) setError(null);
            }}
            onFocus={() => setFocused(true)}
            onBlur={() => setFocused(false)}
            maxLength={10}
            selectionColor={colors.accent}
            accessibilityLabel="Amount in rupees"
            returnKeyType="next"
            submitBehavior="submit"
            onSubmitEditing={() => descriptionRef.current?.focus()}
          />
        </View>
        <TextInput
          ref={descriptionRef}
          style={styles.descriptionInput}
          placeholder="Note (optional)"
          placeholderTextColor={colors.muted}
          value={description}
          onChangeText={setDescription}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          maxLength={80}
          selectionColor={colors.accent}
          accessibilityLabel="Note, optional"
          returnKeyType="done"
          onSubmitEditing={handleAdd}
        />
        <Pressable
          onPress={handleAdd}
          disabled={!canSave}
          style={({ pressed }) => [
            styles.button,
            !canSave && styles.buttonDisabled,
            pressed && canSave && styles.buttonPressed,
          ]}
          accessibilityRole="button"
          accessibilityLabel={saving ? 'Saving' : 'Add expense'}
          accessibilityState={{ disabled: !canSave }}
        >
          <Text style={[styles.buttonText, !canSave && styles.buttonTextDisabled]}>+</Text>
        </Pressable>
      </View>
      {error ? <Text style={styles.error}>{error}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.card,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: colors.border,
    padding: space.md,
    gap: space.sm,
  },
  // A brighter edge while typing shows the form is live.
  cardFocused: { borderColor: colors.accent },
  row: { flexDirection: 'row', alignItems: 'center', gap: space.md },
  amountRow: { flexDirection: 'row', alignItems: 'center', flex: 1 },
  currency: { fontSize: 22, fontFamily: font.semibold, color: colors.muted, marginRight: space.xs },
  currencyActive: { color: colors.accent },
  amountInput: {
    flex: 1,
    fontSize: 22,
    fontFamily: font.semibold,
    color: colors.text,
    paddingVertical: space.xs,
    fontVariant: ['tabular-nums'],
  },
  descriptionInput: {
    flex: 1.2,
    fontSize: 16,
    fontFamily: font.regular,
    color: colors.text,
    paddingVertical: space.sm,
    borderLeftWidth: StyleSheet.hairlineWidth,
    borderLeftColor: colors.border,
    paddingLeft: space.md,
  },
  error: { color: colors.danger, fontSize: 14, fontFamily: font.regular },
  // A 48 dp round button: a "+" says "add" without a label row of its own.
  button: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: colors.accent,
    alignItems: 'center',
    justifyContent: 'center',
  },
  buttonPressed: { backgroundColor: colors.accentPressed },
  buttonDisabled: { backgroundColor: colors.disabled },
  buttonTextDisabled: { color: colors.muted },
  buttonText: { color: colors.onAccent, fontSize: 28, lineHeight: 32, fontFamily: font.semibold },
});
