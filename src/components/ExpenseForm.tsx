import { useRef, useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, type TextInputInstance, View } from 'react-native';

import { Observe } from '../observe';
import { HIT, radius, space, type, themed, useColors } from '../theme';
import { parseRupeesToPaise, sanitizeAmountInput } from '../utils/money';

type Props = {
  onAdd: (amountPaise: number, description: string) => Promise<void>;
};

// The amount is the largest text in the row; past this scale it would crowd out the + button.
const FONT_CAP = 1.3;
const BUTTON = 40;

export function ExpenseForm({ onAdd }: Props) {
  const styles = useStyles();
  const colors = useColors();
  const [amount, setAmount] = useState('');
  const [description, setDescription] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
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
    <View style={styles.card}>
      <View style={styles.row}>
        {/* The whole amount area focuses the field, not just the thin line of text. Screen readers skip
            this wrapper and go straight to the input. */}
        <Pressable style={styles.amountRow} onPress={() => amountRef.current?.focus()} accessible={false}>
          <Text
            style={[styles.currency, amount.length > 0 && styles.currencyActive]}
            maxFontSizeMultiplier={FONT_CAP}
          >
            ₹
          </Text>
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
            maxLength={10}
            maxFontSizeMultiplier={FONT_CAP}
            importantForAutofill="no"
            selectionColor={colors.accent}
            accessibilityLabel="Amount in rupees"
            returnKeyType="next"
            submitBehavior="submit"
            onSubmitEditing={() => descriptionRef.current?.focus()}
          />
        </Pressable>
        <Pressable
          onPress={handleAdd}
          disabled={!canSave}
          hitSlop={(HIT - BUTTON) / 2}
          style={({ pressed }) => [
            styles.button,
            !canSave && styles.buttonDisabled,
            pressed && canSave && styles.buttonPressed,
          ]}
          accessibilityRole="button"
          accessibilityLabel={saving ? 'Saving' : 'Add expense'}
          accessibilityState={{ disabled: !canSave }}
        >
          <View style={[styles.plus, !canSave && styles.plusDisabled]} />
          <View style={[styles.plus, styles.plusUpright, !canSave && styles.plusDisabled]} />
        </Pressable>
      </View>
      <View style={styles.divider} />
      <TextInput
        ref={descriptionRef}
        style={styles.descriptionInput}
        placeholder="Note"
        placeholderTextColor={colors.muted}
        value={description}
        onChangeText={setDescription}
        maxLength={80}
        importantForAutofill="no"
        selectionColor={colors.accent}
        accessibilityLabel="Note, optional"
        returnKeyType="done"
        onSubmitEditing={handleAdd}
      />
      {error ? (
        <Text style={styles.error} accessibilityRole="alert" accessibilityLiveRegion="assertive">
          {error}
        </Text>
      ) : null}
    </View>
  );
}

const useStyles = themed((colors) =>
  StyleSheet.create({
    // An iOS grouped card: the amount and the note are its two rows.
    card: { backgroundColor: colors.card, borderRadius: radius.card, paddingLeft: space.lg },
    row: { flexDirection: 'row', alignItems: 'center', gap: space.md, paddingRight: space.md },
    amountRow: { flexDirection: 'row', alignItems: 'center', flex: 1, minHeight: 60 },
    // Same font box as the input beside it (no Android font padding, centred), so the ₹ and the digits
    // share one baseline.
    currency: {
      ...type.title,
      color: colors.muted,
      marginRight: space.xs,
      includeFontPadding: false,
      textAlignVertical: 'center',
    },
    currencyActive: { color: colors.accent },
    amountInput: {
      ...type.title,
      flex: 1,
      color: colors.text,
      paddingHorizontal: 0,
      paddingVertical: space.xs,
      // Android adds invisible font padding and top-aligns text by default; both push it off-centre.
      includeFontPadding: false,
      textAlignVertical: 'center',
      fontVariant: ['tabular-nums'],
    },
    descriptionInput: {
      ...type.body,
      minHeight: HIT,
      color: colors.text,
      paddingLeft: 0, // Android indents a field by default
      paddingRight: space.lg,
      includeFontPadding: false,
      textAlignVertical: 'center',
    },
    divider: { height: StyleSheet.hairlineWidth, backgroundColor: colors.border },
    error: { ...type.caption, color: colors.danger, paddingRight: space.lg, paddingBottom: space.md },
    button: {
      width: BUTTON,
      height: BUTTON,
      borderRadius: radius.pill,
      backgroundColor: colors.accentFill,
      alignItems: 'center',
      justifyContent: 'center',
    },
    buttonPressed: { backgroundColor: colors.accentPressed, transform: [{ scale: 0.94 }] },
    buttonDisabled: { backgroundColor: colors.disabled },
    // Drawn, not typed: a "+" character sits low in its line.
    plus: {
      position: 'absolute',
      width: 16,
      height: 2.5,
      borderRadius: radius.pill,
      backgroundColor: colors.onAccent,
    },
    plusUpright: { transform: [{ rotate: '90deg' }] },
    plusDisabled: { backgroundColor: colors.muted },
  }),
);
