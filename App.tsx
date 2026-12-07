import { Inter_400Regular, Inter_600SemiBold, Inter_700Bold, useFonts } from '@expo-google-fonts/inter';
import { StatusBar } from 'expo-status-bar';
import { SQLiteProvider, useSQLiteContext } from 'expo-sqlite';
import { Suspense, useCallback, useEffect, useState } from 'react';
import { KeyboardAvoidingView, Platform, StyleSheet, Text, View } from 'react-native';
import { SafeAreaProvider, useSafeAreaInsets } from 'react-native-safe-area-context';
import { ExpenseForm } from './src/components/ExpenseForm';
import { ExpenseHeader } from './src/components/ExpenseHeader';
import { ExpenseList } from './src/components/ExpenseList';
import { migrateDbIfNeeded } from './src/db/database';
import { addExpense, deleteExpense, listExpensesBetween } from './src/db/expenses';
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

  const reload = useCallback(async () => {
    const { from, to } = todayRange();
    setExpenses(await listExpensesBetween(db, from, to));
  }, [db]);

  useEffect(() => {
    reload();
  }, [reload]);

  async function handleAdd(amountPaise: number, description: string) {
    await addExpense(db, { amountPaise, description });
    await reload();
  }

  async function handleDelete(id: string) {
    await deleteExpense(db, id);
    await reload();
  }

  const total = expenses.reduce((sum, e) => sum + e.amountPaise, 0);

  return (
    <KeyboardAvoidingView
      style={[styles.screen, { paddingTop: insets.top + 16, paddingBottom: insets.bottom }]}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <ExpenseHeader totalPaise={total} count={expenses.length} />
      <ExpenseForm onAdd={handleAdd} />
      <ExpenseList expenses={expenses} onDelete={handleDelete} />
      <StatusBar style="dark" />
    </KeyboardAvoidingView>
  );
}

export default function App() {
  const [fontsLoaded] = useFonts({ Inter_400Regular, Inter_600SemiBold, Inter_700Bold });
  if (!fontsLoaded) return null;

  return (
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
