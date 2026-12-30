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

export function ExpenseForm({ onAdd }: Props) {
  const styles = useStyles();
  const colors = useColors();
  const [amount, setAmount] = useState('');
  const [description, setDescription] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [focused, setFocused] = useState(false);
  const amountRef = useRef<TextInputInstance>(null);
  const descriptionRef = useRef<TextInputInstance>(null);

  // The button enables only for an amount that will actually save, so there is no error to show for it.
  const paise = parseRupeesToPaise(amount);
  // A long amount gets smaller text and more room, so its first digits never scroll out of sight.
  const long = amount.length > 6;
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
        {/* The whole amount area focuses the field, not just the thin line of text. Screen readers skip
            this wrapper and go straight to the input. */}
        <Pressable
          style={[styles.amountRow, long && styles.amountRowLong]}
          onPress={() => amountRef.current?.focus()}
          accessible={false}
        >
          <Text
            style={[styles.currency, amount.length > 0 && styles.currencyActive]}
            maxFontSizeMultiplier={FONT_CAP}
          >
            ₹
          </Text>
          <TextInput
            ref={amountRef}
            style={[styles.amountInput, long && styles.amountInputLong]}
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
            maxFontSizeMultiplier={FONT_CAP}
            importantForAutofill="no"
            selectionColor={colors.accent}
            accessibilityLabel="Amount in rupees"
            returnKeyType="next"
            submitBehavior="submit"
            onSubmitEditing={() => descriptionRef.current?.focus()}
          />
        </Pressable>
        <View style={styles.divider} />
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
          importantForAutofill="no"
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
    // The amount gets a little more than the note: it needs room for up to 10 characters at title size.
    amountRow: { flexDirection: 'row', alignItems: 'center', flex: 1.1 },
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
      paddingVertical: space.xs,
      // Android adds invisible font padding and top-aligns text by default; both push it off-centre.
      includeFontPadding: false,
      textAlignVertical: 'center',
      fontVariant: ['tabular-nums'],
    },
    amountRowLong: { flex: 1.8 },
    amountInputLong: { fontSize: 20 },
    descriptionInput: {
      ...type.body,
      flex: 1,
      color: colors.text,
      paddingVertical: space.sm,
      includeFontPadding: false,
      textAlignVertical: 'center',
    },
    // A short, centred rule between the two fields. colors.border is too close to the card to see, so
    // this uses the muted text colour, dimmed.
    divider: { width: 1, height: 24, backgroundColor: colors.muted, opacity: 0.4 },
    error: { ...type.caption, color: colors.danger, paddingBottom: space.xs },
    // A 48 dp rounded square: a "+" says "add" without a label row of its own.
    button: {
      width: HIT,
      height: HIT,
      borderRadius: radius.pill,
      backgroundColor: colors.accentFill,
      alignItems: 'center',
      justifyContent: 'center',
    },
    buttonPressed: { backgroundColor: colors.accentPressed, transform: [{ scale: 0.94 }] },
    buttonDisabled: { backgroundColor: colors.disabled },
    buttonTextDisabled: { color: colors.muted },
    buttonText: { ...type.title, color: colors.onAccent },
  }),
);
