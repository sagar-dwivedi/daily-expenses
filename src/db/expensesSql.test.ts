import type { SQLiteDatabase } from 'expo-sqlite';

import { migrateDbIfNeeded } from './database';
import {
  addExpense,
  backupCounts,
  deleteExpense,
  firstExpenseDate,
  listExpensesBetween,
  restoreExpense,
  totalsBetween,
} from './expenses';
import { memoryDb, type Raw } from './memoryDb';

let mockNextId = 0;
jest.mock('expo-crypto', () => ({ randomUUID: () => `id-${mockNextId++}` }));

// These run the app's real queries on a real SQLite, so they check behaviour, not SQL strings.
let raw: Raw;
let db: SQLiteDatabase;

beforeEach(async () => {
  mockNextId = 0;
  ({ raw, db } = memoryDb());
  await migrateDbIfNeeded(db);
});

const insert = (id: string, createdAt: string) =>
  raw.exec(
    `INSERT INTO expenses (id, amount_paise, created_at, updated_at) VALUES ('${id}', 1000, '${createdAt}', '${createdAt}')`,
  );

const all = (db: SQLiteDatabase) => listExpensesBetween(db, '0000', '9999');

describe('expenses against real SQLite', () => {
  it('adds an expense as pending and lists it back', async () => {
    const added = await addExpense(db, { amountPaise: 1250, description: 'Lunch' });
    const from = new Date(Date.now() - 60_000).toISOString();
    const to = new Date(Date.now() + 60_000).toISOString();

    expect(await listExpensesBetween(db, from, to)).toEqual([added]);
    expect(raw.prepare('SELECT sync_status FROM expenses').all()).toEqual([{ sync_status: 'pending' }]);
  });

  it('lists a half-open range, newest first', async () => {
    insert('a', '2026-12-08T23:59:59.999Z');
    insert('b', '2026-12-09T00:00:00.000Z'); // on the start: included
    insert('c', '2026-12-09T10:00:00.000Z');
    insert('d', '2026-12-10T00:00:00.000Z'); // on the end: excluded

    const rows = await listExpensesBetween(db, '2026-12-09T00:00:00.000Z', '2026-12-10T00:00:00.000Z');

    expect(rows.map((r) => r.id)).toEqual(['c', 'b']);
  });

  it('hides a deleted expense but keeps the row, pending, so the delete can sync', async () => {
    const { id } = await addExpense(db, { amountPaise: 500 });
    raw.exec(`UPDATE expenses SET sync_status = 'synced'`);

    expect(await deleteExpense(db, id)).toBe(true);

    expect(await listExpensesBetween(db, '2000-01-01T00:00:00.000Z', '2100-01-01T00:00:00.000Z')).toEqual([]);
    expect(raw.prepare('SELECT sync_status, deleted_at IS NOT NULL AS gone FROM expenses').all()).toEqual([
      { sync_status: 'pending', gone: 1 },
    ]);
  });

  it('deleting twice or an unknown id changes nothing and reports false', async () => {
    const { id } = await addExpense(db, { amountPaise: 500 });
    await deleteExpense(db, id);

    expect(await deleteExpense(db, id)).toBe(false);
    expect(await deleteExpense(db, 'nope')).toBe(false);
  });

  it('restores a deleted expense, and only a deleted one', async () => {
    const { id } = await addExpense(db, { amountPaise: 500 });

    expect(await restoreExpense(db, id)).toBe(false); // not deleted yet
    await deleteExpense(db, id);
    expect(await restoreExpense(db, id)).toBe(true);
    expect(await all(db)).toHaveLength(1);
  });

  it('leaves deleted expenses out of the entry list and the first-expense date', async () => {
    insert('old', '2026-01-01T00:00:00.000Z');
    insert('new', '2026-06-01T00:00:00.000Z');
    await deleteExpense(db, 'old');

    expect((await all(db)).map((e) => e.createdAt)).toEqual(['2026-06-01T00:00:00.000Z']);
    expect(await firstExpenseDate(db)).toEqual(new Date('2026-06-01T00:00:00.000Z'));
  });

  it('has no first-expense date when empty', async () => {
    expect(await firstExpenseDate(db)).toBeNull();
  });

  it('counts pending rows (a pending delete too) and live expenses', async () => {
    expect(await backupCounts(db)).toEqual({ pending: 0, total: 0 });

    insert('a', '2026-01-01T00:00:00.000Z');
    insert('b', '2026-01-02T00:00:00.000Z');
    insert('c', '2026-01-03T00:00:00.000Z');
    raw.exec(`UPDATE expenses SET sync_status = 'synced'`);
    await addExpense(db, { amountPaise: 100 }); // pending, live
    await deleteExpense(db, 'a'); // pending again, no longer live

    expect(await backupCounts(db)).toEqual({ pending: 2, total: 3 });
  });
});

describe('totalsBetween', () => {
  it('sums each half-open span, skipping deleted rows and rows outside every span', async () => {
    insert('a', '2026-12-01T10:00:00.000Z'); // 1000, in span 0
    insert('b', '2026-12-02T00:00:00.000Z'); // on span 0's end (excluded) and span 1's start (included)
    insert('c', '2026-12-03T10:00:00.000Z'); // in span 1
    insert('d', '2026-12-03T11:00:00.000Z'); // in span 1, deleted
    insert('e', '2026-11-01T10:00:00.000Z'); // before every span
    raw.exec("UPDATE expenses SET deleted_at = '2026-12-04T00:00:00.000Z' WHERE id = 'd'");

    const totals = await totalsBetween(db, [
      { fromIso: '2026-12-01T00:00:00.000Z', toIso: '2026-12-02T00:00:00.000Z' },
      { fromIso: '2026-12-02T00:00:00.000Z', toIso: '2026-12-04T00:00:00.000Z' },
      { fromIso: '2027-01-01T00:00:00.000Z', toIso: '2027-01-02T00:00:00.000Z' },
    ]);

    expect(totals).toEqual([1000, 2000, 0]);
  });

  it('returns nothing for no spans', async () => {
    expect(await totalsBetween(db, [])).toEqual([]);
  });
});
