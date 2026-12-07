import type { SQLiteDatabase } from 'expo-sqlite'

import { supabase } from '../../utils/supabase'

const BATCH_SIZE = 100

type PendingRow = {
  id: string
  amount_paise: number
  description: string
  created_at: string
  updated_at: string
  deleted_at: string | null
}

// Passes run one after another, so overlapping triggers never double-send.
let queue: Promise<void> = Promise.resolve()

// Pushes locally pending expenses to Supabase. Never rejects: a failure leaves
// rows pending, and the next trigger retries them.
export function syncPendingExpenses(db: SQLiteDatabase, userId: string): Promise<void> {
  queue = queue
    .then(() => pushPending(db, userId))
    .catch((e) => console.warn('Expense sync failed; will retry', e))
  return queue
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
    )
    if (rows.length === 0) return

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
    )
    if (error) throw error

    // Only mark rows unchanged since we read them. A row edited or deleted
    // mid-sync has a newer updated_at, so it stays pending for the next pass.
    for (const row of rows) {
      await db.runAsync(
        `UPDATE expenses SET sync_status = 'synced' WHERE id = ? AND updated_at = ?`,
        row.id,
        row.updated_at,
      )
    }

    if (rows.length < BATCH_SIZE) return
  }
}
