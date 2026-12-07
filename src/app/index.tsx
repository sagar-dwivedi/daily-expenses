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
import { dayKey } from '../game/engine';
import { useAnonymousUserId } from '../hooks/useAnonymousUserId';
import { useGame } from '../hooks/useGame';
import { useSyncFailing } from '../hooks/useSyncFailing';
import { addExpense, deleteExpense, listExpensesBetween, restoreExpense } from '../db/expenses';
import { syncPendingExpenses } from '../db/sync';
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
  // Null until the background anonymous sign-in succeeds; the local app never waits on it.
  const userId = useAnonymousUserId(loaded);
  // Sign-in is quick and invisible in the normal case, so only say "Setting up backup…" if it drags.
  const [signInSlow, setSignInSlow] = useState(false);
  useEffect(() => {
    if (!loaded) return;
    const timer = setTimeout(() => setSignInSlow(true), 2000);
    return () => clearTimeout(timer);
  }, [loaded]);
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
    }, [db, markInteractive]),
  );

  // Sync once signed in, and again whenever the app returns to the foreground.
  // Reloading there too moves "today" forward if the app stayed open past midnight.
  useEffect(() => {
    pushChanges();
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'active') {
        void reload();
        pushChanges();
      }
    });
    return () => subscription.remove();
  }, [pushChanges, reload]);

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

  const game = useGame(`${expenses.map((e) => e.id).join()}|${dayKey(new Date())}`, loaded);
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
        signingIn={signInSlow && userId === null}
        onOpenStats={() => router.navigate('/stats')}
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
