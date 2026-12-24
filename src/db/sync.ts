import * as Crypto from 'expo-crypto';
import type { SQLiteDatabase } from 'expo-sqlite';

import { Observe } from '../observe';
import { bumpDataVersion } from './dataVersion';
import { getSupabase } from './supabase';
import { serialized } from './writeLock';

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
let uploads = 0; // passes that sent something, so the UI knows to count again
const listeners = new Set<() => void>();

function setFailing(value: boolean) {
  if (failing === value) return;
  failing = value;
  listeners.forEach((listener) => listener());
}

export function isSyncFailing(): boolean {
  return failing;
}

export function uploadCount(): number {
  return uploads;
}

export function subscribeSyncStatus(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

// Logs a failed pass and reports it to Observe. Report only the code: Postgres error details can
// quote the failing row, i.e. the expense. An empty code means no response came back (offline or a
// timeout), which is a normal state for a local-first app and not worth an error report.
function reportFailure(what: 'sync' | 'restore', e: unknown) {
  console.warn(`Expense ${what} failed; will retry`, e);
  const code = typeof e === 'object' && e !== null && 'code' in e ? String(e.code) : 'unknown';
  if (code === '') return;
  Observe.reportError(new Error(`Expense ${what} failed (${code})`));
}

// Pushes locally pending expenses to Supabase. Never rejects: a failure leaves
// rows pending, flags sync as failing, and the next trigger retries them.
export function syncPendingExpenses(db: SQLiteDatabase, userId: string): Promise<void> {
  queue = queue
    .then(() => rekeyForeignRows(db, userId))
    .then(async () => {
      const started = Date.now();
      const pushed = await pushPending(db, userId);
      // Only when rows moved: a sync runs on every foreground and would mostly log nothing useful.
      // Counts and timings only, never expense data.
      if (pushed > 0) {
        uploads += 1;
        listeners.forEach((listener) => listener());
        Observe.logEvent('backup.pushed', { attributes: { rows: pushed, durationMs: Date.now() - started } });
      }
    })
    .then(
      () => setFailing(false),
      (e) => {
        reportFailure('sync', e);
        setFailing(true);
      },
    );
  return queue;
}

// Rows last backed up under another account (or the old anonymous user) can't be written by this
// one: row-level security rejects an upsert onto an id someone else owns. Give them this account's
// ids, so signing in uploads everything on this device to it. An account signed into before gets the
// ids it already had, so its cloud copies are updated rather than duplicated; rows unchanged since
// then stay synced, so they can't overwrite an edit made meanwhile on another device.
async function rekeyForeignRows(db: SQLiteDatabase, userId: string) {
  await serialized(async () => {
    const rows = await db.getAllAsync<{
      id: string;
      owner: string;
      updated_at: string;
      sync_status: 'pending' | 'synced';
    }>(
      'SELECT id, owner, updated_at, sync_status FROM expenses WHERE owner IS NOT NULL AND owner != ?',
      userId,
    );
    if (rows.length === 0) return;
    const remember = `INSERT OR REPLACE INTO expense_ids (id, origin, owner, synced_version) VALUES (?, ?, ?, ?)`;
    await db.withTransactionAsync(async () => {
      for (const row of rows) {
        const link = await db.getFirstAsync<{ origin: string }>(
          'SELECT origin FROM expense_ids WHERE id = ?',
          row.id,
        );
        const origin = link?.origin ?? row.id;
        const left = row.sync_status === 'synced' ? row.updated_at : null;
        await db.runAsync(remember, row.id, origin, row.owner, left);

        const known = await db.getFirstAsync<{ id: string; synced_version: string | null }>(
          'SELECT id, synced_version FROM expense_ids WHERE origin = ? AND owner = ?',
          origin,
          userId,
        );
        const id = known?.id ?? Crypto.randomUUID();
        if (!known) await db.runAsync(remember, id, origin, userId, null);
        await db.runAsync(
          'UPDATE expenses SET id = ?, owner = ?, sync_status = ? WHERE id = ?',
          id,
          userId,
          known?.synced_version === row.updated_at ? 'synced' : 'pending',
          row.id,
        );
      }
    });
  });
}

const PULL_PAGE = 1000;
// Each restore re-reads this much before its saved position: a write stamped slightly earlier can
// become visible slightly later. Rows already here are left alone, so reading them again is harmless.
const PULL_OVERLAP_MS = 5 * 60 * 1000;

type RemoteRow = {
  id: string;
  amount_paise: number | string;
  description: string | null;
  created_at: string;
  updated_at: string;
  deleted_at: string | null;
  synced_at: string; // set by the server on every write
};

// Postgres hands timestamps back as "2026-01-01T00:00:00+00:00"; the local database stores and
// compares the "...Z" form from toISOString, so normalise before writing.
const iso = (value: string) => new Date(value).toISOString();

// Copies this account's expenses from Supabase into the local database: a new phone gets its
// history back, and edits made on another device arrive. Only rows the server stored since this
// account's last restore here are fetched; the first restore fetches everything. A local row with unsent changes is never overwritten, and a
// remote row only replaces a local one that is older. Returns how many local rows changed;
// never rejects, so a failure just means the next call tries again.
export async function restoreExpenses(db: SQLiteDatabase, userId: string): Promise<number> {
  const started = Date.now();
  const run = queue
    // Usually done by the sync before this. If that failed, pulling first would bring in second copies.
    .then(() => rekeyForeignRows(db, userId))
    .then(() => pullRemote(db, userId));
  queue = run.then(
    () => undefined,
    () => undefined,
  );
  try {
    const changed = await run;
    if (changed > 0) {
      bumpDataVersion();
      Observe.logEvent('backup.restored', {
        attributes: { rows: changed, durationMs: Date.now() - started },
      });
    }
    return changed;
  } catch (e) {
    reportFailure('restore', e);
    return 0;
  }
}

async function pullRemote(db: SQLiteDatabase, userId: string): Promise<number> {
  const supabase = client();
  const cursor = await db.getFirstAsync<{ synced_at: string }>(
    'SELECT synced_at FROM sync_cursors WHERE user_id = ?',
    userId,
  );
  let changed = 0;
  // Keyset paging on (synced_at, id): each page starts after the last row of the previous one, so
  // it stays fast and never skips or repeats a row (offset paging does both on a changing table).
  let after: RemoteRow | null = null;
  while (true) {
    let query = supabase.from('expenses').select('*').eq('user_id', userId);
    if (after) {
      query = query.or(
        `synced_at.gt.${after.synced_at},and(synced_at.eq.${after.synced_at},id.gt.${after.id})`,
      );
    } else if (cursor) {
      const from = new Date(new Date(cursor.synced_at).getTime() - PULL_OVERLAP_MS).toISOString();
      query = query.gte('synced_at', from);
    }
    const { data, error } = await query
      .order('synced_at')
      .order('id')
      .limit(PULL_PAGE)
      .overrideTypes<RemoteRow[], { merge: false }>();
    if (error) throw error;
    const rows = data ?? [];
    if (rows.length === 0) return changed;
    const last = rows[rows.length - 1];

    await serialized(() =>
      db.withTransactionAsync(async () => {
        for (const row of rows) {
          const result = await db.runAsync(
            `INSERT INTO expenses (id, amount_paise, description, created_at, updated_at, deleted_at, sync_status, owner)
           VALUES (?, ?, ?, ?, ?, ?, 'synced', ?)
           ON CONFLICT(id) DO UPDATE SET
             amount_paise = excluded.amount_paise,
             description = excluded.description,
             created_at = excluded.created_at,
             updated_at = excluded.updated_at,
             deleted_at = excluded.deleted_at,
             sync_status = 'synced',
             owner = excluded.owner
           WHERE expenses.sync_status = 'synced' AND excluded.updated_at > expenses.updated_at`,
            row.id,
            Number(row.amount_paise),
            row.description ?? '',
            iso(row.created_at),
            iso(row.updated_at),
            row.deleted_at ? iso(row.deleted_at) : null,
            userId,
          );
          changed += result.changes;
        }
        // Saved with the rows, so an interrupted restore continues from the last complete page.
        await db.runAsync(
          'INSERT OR REPLACE INTO sync_cursors (user_id, synced_at) VALUES (?, ?)',
          userId,
          iso(last.synced_at),
        );
      }),
    );
    if (rows.length < PULL_PAGE) return changed;
    after = last;
  }
}

// A userId only exists when someone is signed in, which needs a configured client.
function client() {
  const supabase = getSupabase();
  if (!supabase) throw new Error('Supabase is not configured');
  return supabase;
}

async function pushPending(db: SQLiteDatabase, userId: string): Promise<number> {
  const supabase = client();
  let pushed = 0;
  while (true) {
    const rows = await db.getAllAsync<PendingRow>(
      `SELECT id, amount_paise, description, created_at, updated_at, deleted_at
       FROM expenses
       WHERE sync_status = 'pending'
       ORDER BY created_at
       LIMIT ?`,
      BATCH_SIZE,
    );
    if (rows.length === 0) return pushed;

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
    await serialized(() =>
      db.withTransactionAsync(async () => {
        for (const row of rows) {
          const result = await db.runAsync(
            `UPDATE expenses SET sync_status = 'synced', owner = ? WHERE id = ? AND updated_at = ?`,
            userId,
            row.id,
            row.updated_at,
          );
          marked += result.changes;
        }
      }),
    );

    // Nothing marked means every row changed mid-sync. Stop here so we don't
    // re-read the same rows in a loop; the next trigger retries them.
    pushed += marked;
    if (marked === 0) return pushed;
    if (rows.length < BATCH_SIZE) return pushed;
  }
}
