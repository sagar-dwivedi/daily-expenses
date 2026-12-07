import { router, useFocusEffect } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useCallback, useEffect, useState } from 'react';
import { AppState, KeyboardAvoidingView, Platform, Pressable, StyleSheet, Text } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ExpenseForm } from '../components/ExpenseForm';
import { ExpenseHeader } from '../components/ExpenseHeader';
import { ExpenseList } from '../components/ExpenseList';
import { UndoBar } from '../components/UndoBar';
import { useAnonymousUserId } from '../hooks/useAnonymousUserId';
import { useSyncFailing } from '../hooks/useSyncFailing';
import { addExpense, deleteExpense, listExpensesBetween, restoreExpense } from '../db/expenses';
import { syncPendingExpenses } from '../db/sync';
import type { Expense } from '../types/expense';
import { colors } from '../theme';

// Local midnight to next local midnight, as UTC ISO strings for the query.
function todayRange() {
  const start = new Date();
  start.setHours(0, 0, 0, 0);
  const end = new Date(start);
  end.setDate(end.getDate() + 1);
  return { from: start.toISOString(), to: end.toISOString() };
}

export default function ExpenseScreen() {
  const db = useSQLiteContext();
  const insets = useSafeAreaInsets();
  const [expenses, setExpenses] = useState<Expense[]>([]);
  // The most recent delete, offered for undo for a few seconds.
  const [lastDeleted, setLastDeleted] = useState<Expense | null>(null);
  // Null until the background anonymous sign-in succeeds; the local app never waits on it.
  const userId = useAnonymousUserId();
  // Backup is paused if we aren't signed in yet or the last attempt failed.
  const syncFailing = useSyncFailing();

  const reload = useCallback(async () => {
    const { from, to } = todayRange();
    setExpenses(await listExpensesBetween(db, from, to));
  }, [db]);

  // Pushes pending local changes; safe to call often, failures retry on the next call.
  const pushChanges = useCallback(() => {
    if (userId) void syncPendingExpenses(db, userId);
  }, [db, userId]);

  // Load on first show and whenever the screen regains focus.
  useFocusEffect(
    useCallback(() => {
      let active = true;
      const { from, to } = todayRange();
      listExpensesBetween(db, from, to).then((rows) => {
        if (active) setExpenses(rows);
      });
      return () => {
        active = false;
      };
    }, [db]),
  );

  // Sync once signed in, and again whenever the app returns to the foreground.
  useEffect(() => {
    pushChanges();
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'active') pushChanges();
    });
    return () => subscription.remove();
  }, [pushChanges]);

  async function handleAdd(amountPaise: number, description: string) {
    await addExpense(db, { amountPaise, description });
    await reload();
    pushChanges();
  }

  async function handleDelete(expense: Expense) {
    await deleteExpense(db, expense.id);
    setLastDeleted(expense);
    await reload();
    pushChanges();
  }

  async function handleUndo() {
    if (!lastDeleted) return;
    const { id } = lastDeleted;
    setLastDeleted(null);
    await restoreExpense(db, id);
    await reload();
    pushChanges();
  }

  const handleUndoExpire = useCallback(() => setLastDeleted(null), []);

  const total = expenses.reduce((sum, e) => sum + e.amountPaise, 0);

  return (
    <KeyboardAvoidingView
      style={[styles.screen, { paddingTop: insets.top + 16, paddingBottom: insets.bottom }]}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <Pressable
        onPress={() => router.push('/stats')}
        style={styles.statsLink}
        accessibilityRole="button"
        accessibilityLabel="Open spending stats"
        hitSlop={10}
      >
        <Text style={styles.statsLinkText}>Stats ›</Text>
      </Pressable>
      <ExpenseHeader
        totalPaise={total}
        count={expenses.length}
        backupFailing={syncFailing}
        signingIn={userId === null}
      />
      <ExpenseForm onAdd={handleAdd} />
      <ExpenseList expenses={expenses} onDelete={handleDelete} />
      <UndoBar expense={lastDeleted} onUndo={handleUndo} onExpire={handleUndoExpire} />
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: colors.background,
    paddingHorizontal: 20,
  },
  statsLink: { alignSelf: 'flex-end', marginBottom: 8 },
  statsLinkText: { color: colors.accent, fontSize: 16, fontFamily: 'Inter_600SemiBold' },
});
