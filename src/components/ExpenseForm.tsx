import { useRef, useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, type TextInputInstance, View } from 'react-native';

import { Observe } from '../observe';
import { colors, HIT, radius, space, type } from '../theme';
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
  // A flat surface; a 1 dp accent edge while typing shows the form is live.
  card: {
    backgroundColor: colors.card,
    borderRadius: radius.card,
    borderWidth: 1,
    borderColor: 'transparent',
    paddingVertical: space.sm,
    paddingLeft: space.lg,
    paddingRight: space.sm,
    gap: space.sm,
  },
  cardFocused: { borderColor: colors.accent },
  row: { flexDirection: 'row', alignItems: 'center', gap: space.md },
  amountRow: { flexDirection: 'row', alignItems: 'center', flex: 1 },
  currency: { ...type.title, color: colors.muted, marginRight: space.xs },
  currencyActive: { color: colors.accent },
  amountInput: {
    ...type.title,
    flex: 1,
    color: colors.text,
    paddingVertical: space.xs,
    fontVariant: ['tabular-nums'],
  },
  descriptionInput: {
    ...type.body,
    flex: 1.2,
    color: colors.text,
    paddingVertical: space.sm,
    borderLeftWidth: StyleSheet.hairlineWidth,
    borderLeftColor: colors.border,
    paddingLeft: space.md,
  },
  error: { ...type.caption, color: colors.danger, paddingBottom: space.xs },
  // A 48 dp rounded square: a "+" says "add" without a label row of its own.
  button: {
    width: HIT,
    height: HIT,
    borderRadius: radius.control,
    backgroundColor: colors.accent,
    alignItems: 'center',
    justifyContent: 'center',
  },
  buttonPressed: { backgroundColor: colors.accentPressed, transform: [{ scale: 0.94 }] },
  buttonDisabled: { backgroundColor: colors.disabled },
  buttonTextDisabled: { color: colors.muted },
  buttonText: { ...type.title, color: colors.onAccent },
});
