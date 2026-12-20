import type { SQLiteDatabase } from 'expo-sqlite';

import { migrateDbIfNeeded } from './database';
import { addExpense, deleteExpense, listExpensesBetween } from './expenses';
import { memoryDb } from './memoryDb';
import { serialized } from './writeLock';

let mockNextId = 0;
jest.mock('expo-crypto', () => ({ randomUUID: () => `id-${mockNextId++}` }));

let db: SQLiteDatabase;

beforeEach(async () => {
  mockNextId = 0;
  ({ db } = memoryDb());
  await migrateDbIfNeeded(db);
});

// Opens a transaction that stays open until released, then fails, the way a sync pass can.
// `opened` settles once the transaction is really open, so the test's own writes land inside it.
function failingTransaction() {
  let release!: () => void;
  let markOpen!: () => void;
  const gate = new Promise<void>((resolve) => (release = resolve));
  const opened = new Promise<void>((resolve) => (markOpen = resolve));
  const done = serialized(() =>
    db.withTransactionAsync(async () => {
      await db.runAsync(
        `INSERT INTO expenses (id, amount_paise, created_at, updated_at) VALUES ('from-sync', 1, 'x', 'x')`,
      );
      markOpen();
      await gate;
      throw new Error('sync failed');
    }),
  ).catch(() => undefined);
  return { release, opened, done };
}

describe('writes during a transaction', () => {
  it('an expense added while a sync transaction is open survives its rollback', async () => {
    const sync = failingTransaction();
    await sync.opened;
    const adding = addExpense(db, { amountPaise: 500, description: 'tea' });
    sync.release();
    await sync.done;
    await adding;

    const rows = await db.getAllAsync<{ id: string; description: string }>(
      'SELECT id, description FROM expenses',
    );
    expect(rows).toEqual([{ id: 'id-0', description: 'tea' }]); // the sync's own row rolled back, the tea stayed
  });

  it('a delete made during one survives too', async () => {
    const kept = await addExpense(db, { amountPaise: 700 });
    const sync = failingTransaction();
    await sync.opened;
    const deleting = deleteExpense(db, kept.id);
    sync.release();
    await sync.done;
    await deleting;

    expect(await listExpensesBetween(db, '0000', '9999')).toHaveLength(0);
  });

  it('keeps running later writes after one task fails', async () => {
    await serialized(() => Promise.reject(new Error('boom'))).catch(() => undefined);
    await expect(serialized(async () => 'next')).resolves.toBe('next');
  });
});
