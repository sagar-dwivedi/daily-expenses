import { router, useFocusEffect } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { useSQLiteContext } from 'expo-sqlite';
import { useCallback, useEffect, useRef, useState } from 'react';
import { AppState, KeyboardAvoidingView, StyleSheet } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ExpenseForm } from '../components/ExpenseForm';
import { GameBar } from '../components/GameBar';
import { ExpenseHeader } from '../components/ExpenseHeader';
import { ExpenseList } from '../components/ExpenseList';
import { UndoBar } from '../components/UndoBar';
import { useAuthUser } from '../hooks/useAuthUser';
import { useGame } from '../hooks/useGame';
import { useSyncFailing } from '../hooks/useSyncFailing';
import { addExpense, deleteExpense, listExpensesBetween, restoreExpense } from '../db/expenses';
import { bumpDataVersion, useDataVersion } from '../db/dataVersion';
import type { Expense } from '../types/expense';
import { Observe, useObserve } from '../observe';
import { colors, space } from '../theme';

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
  const { markInteractive } = useObserve();
  const [expenses, setExpenses] = useState<Expense[]>([]);
  // True once today's expenses have loaded for the first time.
  const [loaded, setLoaded] = useState(false);
  const splashHidden = useRef(false);
  // The most recent delete, offered for undo for a few seconds.
  const [lastDeleted, setLastDeleted] = useState<Expense | null>(null);
  // Undefined until the stored session is read, null when signed out; the local app never waits on it.
  const user = useAuthUser(loaded);
  const version = useDataVersion();
  // Backup is paused if the last attempt failed.
  const syncFailing = useSyncFailing();

  // Load on first show, when the screen regains focus, and whenever the expense data changes.
  useFocusEffect(
    useCallback(() => {
      let active = true;
      const { from, to } = todayRange();
      listExpensesBetween(db, from, to)
        .then((rows) => {
          if (!active) return;
          setExpenses(rows);
          setLoaded(true);
          // The screen is usable once today's expenses are on it. Only the first call counts.
          markInteractive();
        })
        .catch((e) => Observe.reportError(e)) // the screen stays empty rather than the splash hanging
        .finally(() => {
          // Reveal the app only now, so "Nothing logged yet" and a zero total never flash first.
          if (splashHidden.current) return;
          splashHidden.current = true;
          requestAnimationFrame(() => void SplashScreen.hideAsync());
        });
      return () => {
        active = false;
      };
      // `version` is a deliberate trigger: reload when the expense data changes.
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [db, markInteractive, version]),
  );

  // A new day may have started while the app was in the background: bump so "today" moves on.
  useEffect(() => {
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'active') bumpDataVersion();
    });
    return () => subscription.remove();
  }, []);

  async function handleAdd(amountPaise: number, description: string) {
    await addExpense(db, { amountPaise, description });
  }

  async function handleDelete(expense: Expense) {
    await deleteExpense(db, expense.id);
    setLastDeleted(expense);
  }

  async function handleUndo() {
    if (!lastDeleted) return;
    const { id } = lastDeleted;
    setLastDeleted(null);
    await restoreExpense(db, id);
  }

  const handleUndoExpire = useCallback(() => setLastDeleted(null), []);

  const game = useGame(loaded);
  const total = expenses.reduce((sum, e) => sum + e.amountPaise, 0);

  return (
    <KeyboardAvoidingView
      style={[styles.screen, { paddingTop: insets.top + space.md, paddingBottom: insets.bottom }]}
      // Android is edge-to-edge, so the window doesn't resize for the keyboard: it needs padding too.
      behavior="padding"
    >
      <ExpenseHeader
        totalPaise={total}
        count={expenses.length}
        backupFailing={syncFailing}
        signedIn={user === undefined ? undefined : user !== null}
        accountInitial={user?.email[0]}
        onOpenStats={() => router.navigate('/stats')}
        onOpenAccount={() => router.navigate('/account')}
      />
      <GameBar game={game} onPress={() => router.navigate('/badges')} />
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
    paddingHorizontal: space.xl,
  },
});
