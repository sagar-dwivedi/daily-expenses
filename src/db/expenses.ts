import * as Crypto from 'expo-crypto';
import type { SQLiteDatabase } from 'expo-sqlite';

import type { Expense } from '../types/expense';
import { bumpDataVersion } from './dataVersion';
import { serialized } from './writeLock';

// Raw SQLite row shape; mapped to the app's Expense type below.
type ExpenseRow = {
  id: string;
  amount_paise: number;
  description: string;
  created_at: string;
  updated_at: string;
};

function toExpense(row: ExpenseRow): Expense {
  return {
    id: row.id,
    amountPaise: row.amount_paise,
    description: row.description,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

function assertValidAmount(amountPaise: number) {
  if (!Number.isInteger(amountPaise) || amountPaise <= 0) {
    throw new Error(`Amount must be a positive whole number of paise, got ${amountPaise}`);
  }
}

export async function addExpense(
  db: SQLiteDatabase,
  input: { amountPaise: number; description?: string },
): Promise<Expense> {
  assertValidAmount(input.amountPaise);
  const now = new Date().toISOString();
  const expense: Expense = {
    id: Crypto.randomUUID(),
    amountPaise: input.amountPaise,
    description: input.description ?? '',
    createdAt: now,
    updatedAt: now,
  };

  await serialized(() =>
    db.runAsync(
      `INSERT INTO expenses (id, amount_paise, description, created_at, updated_at, sync_status)
       VALUES (?, ?, ?, ?, ?, 'pending')`,
      expense.id,
      expense.amountPaise,
      expense.description,
      expense.createdAt,
      expense.updatedAt,
    ),
  );
  bumpDataVersion();

  return expense;
}

// Earliest live expense, used to decide how many years the yearly view covers.
export async function firstExpenseDate(db: SQLiteDatabase): Promise<Date | null> {
  const row = await db.getFirstAsync<{ first: string | null }>(
    `SELECT MIN(created_at) AS first FROM expenses WHERE deleted_at IS NULL`,
  );
  return row?.first ? new Date(row.first) : null;
}

// Half-open range on UTC ISO timestamps: fromIso <= created_at < toIso.
export async function listExpensesBetween(
  db: SQLiteDatabase,
  fromIso: string,
  toIso: string,
): Promise<Expense[]> {
  const rows = await db.getAllAsync<ExpenseRow>(
    `SELECT id, amount_paise, description, created_at, updated_at
     FROM expenses
     WHERE deleted_at IS NULL AND created_at >= ? AND created_at < ?
     ORDER BY created_at DESC, id DESC`,
    fromIso,
    toIso,
  );
  return rows.map(toExpense);
}

// Total paise inside each half-open span (from <= created_at < to), all in one query. The spans'
// bounds are computed by the caller in local time, so no time-zone logic lives in the SQL.
export async function totalsBetween(
  db: SQLiteDatabase,
  spans: { fromIso: string; toIso: string }[],
): Promise<number[]> {
  if (spans.length === 0) return [];
  const sums = spans
    .map(
      (_, i) =>
        `COALESCE(SUM(CASE WHEN created_at >= ? AND created_at < ? THEN amount_paise END), 0) AS s${i}`,
    )
    .join(', ');
  // The outer bounds let SQLite use the created_at index instead of scanning every row.
  const from = spans.reduce((min, s) => (s.fromIso < min ? s.fromIso : min), spans[0].fromIso);
  const to = spans.reduce((max, s) => (s.toIso > max ? s.toIso : max), spans[0].toIso);
  const row = await db.getFirstAsync<Record<string, number>>(
    `SELECT ${sums} FROM expenses WHERE deleted_at IS NULL AND created_at >= ? AND created_at < ?`,
    ...spans.flatMap((s) => [s.fromIso, s.toIso]),
    from,
    to,
  );
  return spans.map((_, i) => row?.[`s${i}`] ?? 0);
}

// Soft delete so the deletion can be synced to Supabase later.
export async function deleteExpense(db: SQLiteDatabase, id: string): Promise<boolean> {
  const now = new Date().toISOString();
  const result = await serialized(() =>
    db.runAsync(
      `UPDATE expenses
       SET deleted_at = ?, updated_at = ?, sync_status = 'pending'
       WHERE id = ? AND deleted_at IS NULL`,
      now,
      now,
      id,
    ),
  );
  bumpDataVersion();
  return result.changes > 0;
}

// Moves an expense one calendar day back, keeping its time of day, for one logged on the wrong day.
// Marked pending so the next sync pushes the new date to Supabase.
export async function moveExpenseToPreviousDay(db: SQLiteDatabase, id: string): Promise<boolean> {
  const changed = await serialized(async () => {
    const row = await db.getFirstAsync<{ created_at: string }>(
      `SELECT created_at FROM expenses WHERE id = ? AND deleted_at IS NULL`,
      id,
    );
    if (!row) return false;
    const date = new Date(row.created_at);
    date.setDate(date.getDate() - 1); // local calendar day, so DST doesn't shift the time of day
    const result = await db.runAsync(
      `UPDATE expenses SET created_at = ?, updated_at = ?, sync_status = 'pending' WHERE id = ?`,
      date.toISOString(),
      new Date().toISOString(),
      id,
    );
    return result.changes > 0;
  });
  if (changed) bumpDataVersion();
  return changed;
}

// Undoes a move: puts back the exact timestamp the expense had before.
export async function setExpenseCreatedAt(
  db: SQLiteDatabase,
  id: string,
  createdAt: string,
): Promise<boolean> {
  const result = await serialized(() =>
    db.runAsync(
      `UPDATE expenses SET created_at = ?, updated_at = ?, sync_status = 'pending'
       WHERE id = ? AND deleted_at IS NULL`,
      createdAt,
      new Date().toISOString(),
      id,
    ),
  );
  if (result.changes > 0) bumpDataVersion();
  return result.changes > 0;
}

// Undoes a soft delete. Clearing deleted_at and marking the row pending lets the
// next sync push the restored row, the same way the delete was pushed.
export async function restoreExpense(db: SQLiteDatabase, id: string): Promise<boolean> {
  const result = await serialized(() =>
    db.runAsync(
      `UPDATE expenses
       SET deleted_at = NULL, updated_at = ?, sync_status = 'pending'
       WHERE id = ? AND deleted_at IS NOT NULL`,
      new Date().toISOString(),
      id,
    ),
  );
  bumpDataVersion();
  return result.changes > 0;
}

// Timestamps of every live expense, for the game's streaks and XP.
export async function listAllEntries(db: SQLiteDatabase): Promise<{ createdAt: string }[]> {
  const rows = await db.getAllAsync<{ created_at: string }>(
    `SELECT created_at FROM expenses WHERE deleted_at IS NULL`,
  );
  return rows.map((r) => ({ createdAt: r.created_at }));
}

// Backup progress for the Account screen: rows still waiting to upload (a pending delete counts,
// it still has to reach the cloud) and how many live expenses there are in total.
export async function backupCounts(db: SQLiteDatabase): Promise<{ pending: number; total: number }> {
  const row = await db.getFirstAsync<{ pending: number | null; total: number }>(
    `SELECT SUM(sync_status = 'pending') AS pending, SUM(deleted_at IS NULL) AS total FROM expenses`,
  );
  return { pending: row?.pending ?? 0, total: row?.total ?? 0 };
}
