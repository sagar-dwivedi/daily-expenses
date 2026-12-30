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
  setExpenseCreatedAt,
} from '../db/expenses';
import { haptics } from '../haptics';
import { Observe } from '../observe';
import type { Expense } from '../types/expense';

// The most recent change that can still be undone.
export type Change = { kind: 'delete' | 'move'; expense: Expense };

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
  // The most recent delete or move, offered for undo until dismissed.
  const [lastChange, setLastChange] = useState<Change | null>(null);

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
        .catch((e) => Observe.reportError(e)) // the screen offers a retry rather than the splash hanging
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

  // Both report whether the change was saved, so a swiped row knows to come back if it wasn't.
  const remove = useCallback(
    async (expense: Expense) => {
      // Callers fire this without awaiting, so a failed write is reported here; the row simply stays.
      try {
        await deleteExpense(db, expense.id);
        haptics.deleted();
        setLastChange({ kind: 'delete', expense });
        return true;
      } catch (e) {
        Observe.reportError(e);
        return false;
      }
    },
    [db],
  );

  const moveToYesterday = useCallback(
    async (expense: Expense) => {
      try {
        const moved = await moveExpenseToPreviousDay(db, expense.id);
        if (moved) setLastChange({ kind: 'move', expense });
        return moved;
      } catch (e) {
        Observe.reportError(e);
        return false;
      }
    },
    [db],
  );

  const undo = useCallback(async () => {
    if (!lastChange) return;
    const change = lastChange;
    setLastChange(null);
    try {
      if (change.kind === 'delete') await restoreExpense(db, change.expense.id);
      else await setExpenseCreatedAt(db, change.expense.id, change.expense.createdAt);
    } catch (e) {
      Observe.reportError(e);
      setLastChange(change); // still offered, so the tap isn't silently lost
    }
  }, [db, lastChange]);

  const dismissUndo = useCallback(() => setLastChange(null), []);

  const totalPaise = expenses.reduce((sum, e) => sum + e.amountPaise, 0);

  return {
    expenses,
    totalPaise,
    loaded,
    settled,
    lastChange,
    add,
    remove,
    moveToYesterday,
    undo,
    dismissUndo,
  };
}
