import { useFocusEffect } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useCallback, useState } from 'react';

import { useDataVersion } from '../db/dataVersion';
import {
  addExpense,
  deleteExpense,
  listExpensesBetween,
  moveExpenseToPreviousDay,
  restoreExpense,
} from '../db/expenses';
import { haptics } from '../haptics';
import { Observe } from '../observe';
import type { Expense } from '../types/expense';

// Local midnight to next local midnight, as UTC ISO strings for the query.
function todayRange() {
  const start = new Date();
  start.setHours(0, 0, 0, 0);
  const end = new Date(start);
  end.setDate(end.getDate() + 1);
  return { from: start.toISOString(), to: end.toISOString() };
}

// Today's expenses and the actions on them. Reloads on focus and whenever the data version changes.
// `loaded` turns true once the first load has succeeded; `settled` once it has finished either way.
export function useExpenses() {
  const db = useSQLiteContext();
  const version = useDataVersion();
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [settled, setSettled] = useState(false);
  // The most recent delete, offered for undo until dismissed.
  const [lastDeleted, setLastDeleted] = useState<Expense | null>(null);

  useFocusEffect(
    useCallback(() => {
      let active = true;
      const { from, to } = todayRange();
      listExpensesBetween(db, from, to)
        .then((rows) => {
          if (!active) return;
          setExpenses(rows);
          setLoaded(true);
        })
        .catch((e) => Observe.reportError(e)) // the screen stays empty rather than the splash hanging
        .finally(() => setSettled(true));
      return () => {
        active = false;
      };
      // `version` is a deliberate trigger: reload when the expense data changes.
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [db, version]),
  );

  const add = useCallback(
    async (amountPaise: number, description: string) => {
      await addExpense(db, { amountPaise, description });
      haptics.added();
    },
    [db],
  );

  const remove = useCallback(
    async (expense: Expense) => {
      // Callers fire this without awaiting, so a failed write is reported here; the row simply stays.
      try {
        await deleteExpense(db, expense.id);
        haptics.deleted();
        setLastDeleted(expense);
      } catch (e) {
        Observe.reportError(e);
      }
    },
    [db],
  );

  const moveToYesterday = useCallback(
    async (expense: Expense) => {
      try {
        await moveExpenseToPreviousDay(db, expense.id);
      } catch (e) {
        Observe.reportError(e);
      }
    },
    [db],
  );

  const undo = useCallback(async () => {
    if (!lastDeleted) return;
    const deleted = lastDeleted;
    setLastDeleted(null);
    try {
      await restoreExpense(db, deleted.id);
    } catch (e) {
      Observe.reportError(e);
      setLastDeleted(deleted); // still offered, so the tap isn't silently lost
    }
  }, [db, lastDeleted]);

  const dismissUndo = useCallback(() => setLastDeleted(null), []);

  const totalPaise = expenses.reduce((sum, e) => sum + e.amountPaise, 0);

  return {
    expenses,
    totalPaise,
    loaded,
    settled,
    lastDeleted,
    add,
    remove,
    moveToYesterday,
    undo,
    dismissUndo,
  };
}
