import type { SQLiteDatabase } from 'expo-sqlite';

import { migrateDbIfNeeded } from './database';
import { addExpense, deleteExpense, restoreExpense } from './expenses';
import { memoryDb, type Raw } from './memoryDb';
import { restoreExpenses, syncPendingExpenses } from './sync';

// Whole backup passes on the real SQL, against a small in-memory stand-in for the cloud table that
// stamps synced_at on every write, as the database trigger does.
type CloudRow = {
  id: string;
  user_id: string;
  amount_paise: number;
  description: string;
  created_at: string;
  updated_at: string;
  deleted_at: string | null;
  synced_at: string;
};
const mockCloud = new Map<string, CloudRow>();
let mockServerTime = 0;
let mockIds = 0;

function mockStore(row: Omit<CloudRow, 'synced_at'>) {
  mockServerTime += 60 * 60 * 1000; // an hour apart, so the restore overlap can't hide a missed row
  mockCloud.set(row.id, { ...row, synced_at: new Date(mockServerTime).toISOString() });
}

jest.mock('expo-crypto', () => ({ randomUUID: () => `id-${++mockIds}` }));
jest.mock('../observe', () => ({ Observe: { reportError: jest.fn(), logEvent: jest.fn() } }));
jest.mock('./supabase', () => ({
  getSupabase: () => ({
    from: () => ({
      upsert: async (rows: Omit<CloudRow, 'synced_at'>[]) => {
        rows.forEach(mockStore);
        return { error: null };
      },
      select: () => {
        let user = '';
        let from = '';
        const query = {
          eq: (_column: string, value: string) => ((user = value), query),
          gte: (column: string, value: string) => {
            if (column !== 'synced_at') throw new Error(`unexpected filter on ${column}`);
            from = value;
            return query;
          },
          order: () => query,
          limit: () => query,
          overrideTypes: async () => ({
            data: [...mockCloud.values()]
              .filter((r) => r.user_id === user && r.synced_at >= from)
              .sort((a, b) => (a.synced_at < b.synced_at ? -1 : 1)),
            error: null,
          }),
        };
        return query;
      },
    }),
  }),
}));

async function phone() {
  const { raw, db } = memoryDb();
  await migrateDbIfNeeded(db);
  return { raw, db };
}

// What useBackup does on sign-in and on returning to the app.
async function backup(db: SQLiteDatabase, userId: string) {
  await syncPendingExpenses(db, userId);
  await restoreExpenses(db, userId);
}

// Edits are told apart by a millisecond timestamp; a test can make two within one.
const nextMillisecond = () => new Promise((resolve) => setTimeout(resolve, 2));

const ids = (raw: Raw) =>
  (raw.prepare('SELECT id FROM expenses ORDER BY id').all() as { id: string }[]).map((r) => r.id);
const cloudIds = (userId: string) =>
  [...mockCloud.values()].filter((r) => r.user_id === userId).map((r) => r.id);
const cloudRow = (id: string, updatedAt: string) => ({
  id,
  user_id: 'A',
  amount_paise: 100,
  description: '',
  created_at: updatedAt,
  updated_at: updatedAt,
  deleted_at: null,
});

beforeEach(() => {
  mockCloud.clear();
  mockServerTime = Date.parse('2026-01-01T00:00:00.000Z');
  mockIds = 0;
});

describe('restoring', () => {
  it('brings back all history on a new phone that logged something before signing in', async () => {
    mockStore(cloudRow('old-1', '2026-01-01T00:00:00.000Z'));
    mockStore(cloudRow('old-2', '2026-01-02T00:00:00.000Z'));
    const { raw, db } = await phone();
    await addExpense(db, { amountPaise: 500 });

    await backup(db, 'A');

    expect(ids(raw)).toEqual(['id-1', 'old-1', 'old-2']);
  });

  it('receives a row another device edited earlier but uploaded later', async () => {
    const { raw, db } = await phone();
    await addExpense(db, { amountPaise: 500 });
    await backup(db, 'A');
    mockStore(cloudRow('late', '2026-01-01T00:00:00.000Z'));

    await backup(db, 'A');

    expect(ids(raw)).toEqual(['id-1', 'late']);
  });
});

describe('switching accounts', () => {
  it('uploads to a second account under new ids, and reuses the old ids on the way back', async () => {
    const { raw, db } = await phone();
    await addExpense(db, { amountPaise: 500 });
    for (const user of ['A', 'B', 'A', 'B', 'A']) await backup(db, user);

    expect(cloudIds('A')).toEqual(['id-1']);
    expect(cloudIds('B')).toEqual(['id-2']);
    expect(ids(raw)).toEqual(['id-1']);
  });

  it('carries a change made under the other account back to the first', async () => {
    const { db } = await phone();
    await addExpense(db, { amountPaise: 500 });
    await backup(db, 'A');
    await backup(db, 'B');
    await nextMillisecond();
    await deleteExpense(db, 'id-2');

    await backup(db, 'A');

    expect(mockCloud.get('id-1')?.deleted_at).not.toBeNull();
  });

  it('keeps an unsent change when the account is left before it uploads', async () => {
    const { db } = await phone();
    await addExpense(db, { amountPaise: 500 });
    await backup(db, 'A');
    await nextMillisecond();
    await deleteExpense(db, 'id-1');
    await backup(db, 'B');

    await backup(db, 'A');

    expect(mockCloud.get('id-1')?.deleted_at).not.toBeNull();
    expect(await restoreExpense(db, 'id-1')).toBe(true);
  });

  it('does not overwrite an edit made on another device while away', async () => {
    const { raw, db } = await phone();
    await addExpense(db, { amountPaise: 500 });
    await backup(db, 'A');
    await backup(db, 'B');
    mockStore({ ...cloudRow('id-1', '2099-01-01T00:00:00.000Z'), amount_paise: 900 });

    await backup(db, 'A');

    expect(mockCloud.get('id-1')?.amount_paise).toBe(900);
    expect(raw.prepare('SELECT amount_paise FROM expenses').all()).toEqual([{ amount_paise: 900 }]);
  });
});
