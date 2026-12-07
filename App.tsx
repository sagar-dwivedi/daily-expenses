import { Inter_400Regular, Inter_600SemiBold, Inter_700Bold, useFonts } from '@expo-google-fonts/inter';
import { StatusBar } from 'expo-status-bar';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SQLiteProvider, useSQLiteContext } from 'expo-sqlite';
import { Suspense, useCallback, useEffect, useState } from 'react';
import { AppState, KeyboardAvoidingView, Platform, StyleSheet, Text, View } from 'react-native';
import { SafeAreaProvider, useSafeAreaInsets } from 'react-native-safe-area-context';
import { ExpenseForm } from './src/components/ExpenseForm';
import { ExpenseHeader } from './src/components/ExpenseHeader';
import { ExpenseList } from './src/components/ExpenseList';
import { useAnonymousUserId } from './src/hooks/useAnonymousUserId';
import { useSyncFailing } from './src/hooks/useSyncFailing';
import { migrateDbIfNeeded } from './src/db/database';
import { addExpense, deleteExpense, listExpensesBetween, restoreExpense } from './src/db/expenses';
import { UndoBar } from './src/components/UndoBar';
import { syncPendingExpenses } from './src/db/sync';
import type { Expense } from './src/types/expense';
import { colors } from './src/theme';

// Local midnight to next local midnight, as UTC ISO strings for the query.
function todayRange() {
  const start = new Date();
  start.setHours(0, 0, 0, 0);
  const end = new Date(start);
  end.setDate(end.getDate() + 1);
  return { from: start.toISOString(), to: end.toISOString() };
}

function ExpenseScreen() {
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

  useEffect(() => {
    reload();
  }, [reload]);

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
      <ExpenseHeader
        totalPaise={total}
        count={expenses.length}
        backupPaused={syncFailing || userId === null}
      />
      <ExpenseForm onAdd={handleAdd} />
      <ExpenseList expenses={expenses} onDelete={handleDelete} />
      <UndoBar expense={lastDeleted} onUndo={handleUndo} onExpire={handleUndoExpire} />
      <StatusBar style="light" />
    </KeyboardAvoidingView>
  );
}

export default function App() {
  const [fontsLoaded] = useFonts({ Inter_400Regular, Inter_600SemiBold, Inter_700Bold });
  if (!fontsLoaded) return null;

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SafeAreaProvider>
        <Suspense
          fallback={
            <View style={styles.centered}>
              <Text style={styles.loading}>Loading…</Text>
            </View>
          }
        >
          <SQLiteProvider databaseName="expenses.db" onInit={migrateDbIfNeeded} useSuspense>
            <ExpenseScreen />
          </SQLiteProvider>
        </Suspense>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: colors.background,
    paddingHorizontal: 20,
  },
  centered: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.background,
  },
  loading: { color: colors.muted, fontFamily: 'Inter_400Regular' },
});
