import { Alert, FlatList, Pressable, StyleSheet, Text, View } from 'react-native';

import { colors, font } from '../theme';
import type { Expense } from '../types/expense';
import { formatPaise } from '../utils/money';

type Props = {
  expenses: Expense[];
  onDelete: (id: string) => Promise<void>;
};

function formatTime(iso: string) {
  return new Date(iso).toLocaleTimeString(undefined, {
    hour: 'numeric',
    minute: '2-digit',
  });
}

function confirmDelete(expense: Expense, onDelete: Props['onDelete']) {
  Alert.alert('Delete expense?', `${formatPaise(expense.amountPaise)} will be removed.`, [
    { text: 'Cancel', style: 'cancel' },
    { text: 'Delete', style: 'destructive', onPress: () => onDelete(expense.id) },
  ]);
}

export function ExpenseList({ expenses, onDelete }: Props) {
  return (
    <View style={styles.wrapper}>
      <View style={styles.sectionHeader}>
        <Text style={styles.sectionTitle}>Recent today</Text>
        {expenses.length > 0 ? (
          <Text style={styles.hint}>Long-press to delete</Text>
        ) : null}
      </View>

      <View style={styles.card}>
        <FlatList
          data={expenses}
          keyExtractor={(item) => item.id}
          keyboardShouldPersistTaps="handled"
          ItemSeparatorComponent={Separator}
          ListEmptyComponent={
            <View style={styles.empty}>
              <View style={styles.emptyIcon}>
                <Text style={styles.emptyIconText}>₹</Text>
              </View>
              <Text style={styles.emptyTitle}>Nothing logged yet</Text>
              <Text style={styles.emptyBody}>Your expenses for today will show up here.</Text>
            </View>
          }
          renderItem={({ item }) => (
            <Pressable
              onLongPress={() => confirmDelete(item, onDelete)}
              delayLongPress={400}
              style={({ pressed }) => [styles.row, pressed && styles.rowPressed]}
              accessibilityRole="button"
              accessibilityLabel={`${item.description || 'Expense'}, ${formatPaise(item.amountPaise)}`}
              accessibilityHint="Long press to delete"
            >
              <View style={styles.avatar}>
                <Text style={styles.avatarText}>
                  {(item.description.trim()[0] ?? '₹').toUpperCase()}
                </Text>
              </View>
              <View style={styles.rowMain}>
                <Text style={styles.rowDescription} numberOfLines={1}>
                  {item.description || 'No description'}
                </Text>
                <Text style={styles.rowTime}>{formatTime(item.createdAt)}</Text>
              </View>
              <Text style={styles.rowAmount}>{formatPaise(item.amountPaise)}</Text>
            </Pressable>
          )}
        />
      </View>
    </View>
  );
}

function Separator() {
  return <View style={styles.separator} />;
}

const styles = StyleSheet.create({
  wrapper: { flex: 1, marginTop: 24 },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'baseline',
    marginBottom: 8,
  },
  sectionTitle: { fontSize: 16, fontFamily: font.semibold, color: colors.text },
  hint: { fontSize: 12, fontFamily: font.regular, color: colors.muted },
  card: {
    flex: 1,
    backgroundColor: colors.card,
    borderRadius: 16,
    overflow: 'hidden',
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    paddingHorizontal: 16,
    backgroundColor: colors.card,
  },
  rowPressed: { backgroundColor: colors.accentSoft },
  separator: {
    height: StyleSheet.hairlineWidth,
    backgroundColor: colors.border,
    marginLeft: 68,
  },
  avatar: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: colors.accentSoft,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  avatarText: { fontSize: 15, fontFamily: font.semibold, color: colors.accent },
  rowMain: { flex: 1, marginRight: 12 },
  rowDescription: { fontSize: 16, fontFamily: font.regular, color: colors.text },
  rowTime: { fontSize: 13, fontFamily: font.regular, color: colors.muted, marginTop: 2 },
  rowAmount: {
    fontSize: 16,
    fontFamily: font.semibold,
    color: colors.text,
    fontVariant: ['tabular-nums'],
  },
  empty: { alignItems: 'center', paddingVertical: 36, paddingHorizontal: 24 },
  emptyIcon: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: colors.accentSoft,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
  },
  emptyIconText: { fontSize: 20, fontFamily: font.semibold, color: colors.accent },
  emptyTitle: { fontSize: 16, fontFamily: font.semibold, color: colors.text },
  emptyBody: {
    color: colors.muted,
    marginTop: 4,
    fontFamily: font.regular,
    textAlign: 'center',
  },
});
