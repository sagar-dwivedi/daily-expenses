import type { SQLiteDatabase } from 'expo-sqlite';

import { Observe } from '../observe';
import { supabase } from './supabase';

const BATCH_SIZE = 100;

type PendingRow = {
  id: string;
  amount_paise: number;
  description: string;
  created_at: string;
  updated_at: string;
  deleted_at: string | null;
};

// Passes run one after another, so overlapping triggers never double-send.
let queue: Promise<void> = Promise.resolve();

// Whether the most recent pass failed. The UI reads this to show that changes
// are only saved on this device for now.
let failing = false;
const listeners = new Set<() => void>();

function setFailing(value: boolean) {
  if (failing === value) return;
  failing = value;
  listeners.forEach((listener) => listener());
}

export function isSyncFailing(): boolean {
  return failing;
}

export function subscribeSyncStatus(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

// Pushes locally pending expenses to Supabase. Never rejects: a failure leaves
// rows pending, flags sync as failing, and the next trigger retries them.
export function syncPendingExpenses(db: SQLiteDatabase, userId: string): Promise<void> {
  queue = queue
    .then(() => pushPending(db, userId))
    .then(
      () => setFailing(false),
      (e) => {
        console.warn('Expense sync failed; will retry', e);
        // Report only the code: Postgres error details can quote the failing row, i.e. the expense.
        const code = typeof e === 'object' && e !== null && 'code' in e ? String(e.code) : 'unknown';
        Observe.reportError(new Error(`Expense sync failed (${code})`));
        setFailing(true);
      },
    );
  return queue;
}

async function pushPending(db: SQLiteDatabase, userId: string) {
  while (true) {
    const rows = await db.getAllAsync<PendingRow>(
      `SELECT id, amount_paise, description, created_at, updated_at, deleted_at
       FROM expenses
       WHERE sync_status = 'pending'
       ORDER BY created_at
       LIMIT ?`,
      BATCH_SIZE,
    );
    if (rows.length === 0) return;

    const { error } = await supabase.from('expenses').upsert(
      rows.map((row) => ({
        id: row.id,
        user_id: userId,
        amount_paise: row.amount_paise,
        description: row.description,
        created_at: row.created_at,
        updated_at: row.updated_at,
        deleted_at: row.deleted_at,
      })),
      { onConflict: 'id' },
    );
    if (error) throw error;

    // Only mark rows unchanged since we read them. A row edited or deleted
    // mid-sync has a newer updated_at, so it stays pending for the next pass.
    // One transaction keeps the marks all-or-nothing.
    let marked = 0;
    await db.withTransactionAsync(async () => {
      for (const row of rows) {
        const result = await db.runAsync(
          `UPDATE expenses SET sync_status = 'synced' WHERE id = ? AND updated_at = ?`,
          row.id,
          row.updated_at,
        );
        marked += result.changes;
      }
    });

    // Nothing marked means every row changed mid-sync. Stop here so we don't
    // re-read the same rows in a loop; the next trigger retries them.
    if (marked === 0) return;
    if (rows.length < BATCH_SIZE) return;
  }
}
