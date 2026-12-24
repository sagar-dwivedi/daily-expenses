import type { SQLiteDatabase } from 'expo-sqlite';

import { migrateDbIfNeeded } from './database';
import { moveExpenseToPreviousDay } from './expenses';
import { memoryDb } from './memoryDb';
import {
  isSyncFailing,
  restoreExpenses,
  subscribeSyncStatus,
  syncPendingExpenses,
  uploadCount,
} from './sync';

jest.mock('expo-crypto', () => ({ randomUUID: () => 'new-id' }));

const mockReportError = jest.fn();
jest.mock('../observe', () => ({
  Observe: { reportError: (e: unknown) => mockReportError(e), logEvent: jest.fn() },
}));

const mockUpsert = jest.fn();
const mockPull = jest.fn();
// The select chain: every step returns itself and the last one resolves to what mockPull returns.
const pullChain: {
  eq: jest.Mock;
  gte: jest.Mock;
  or: jest.Mock;
  order: jest.Mock;
  limit: jest.Mock;
  overrideTypes: () => unknown;
} = {
  eq: jest.fn(() => pullChain),
  gte: jest.fn(() => pullChain),
  or: jest.fn(() => pullChain),
  order: jest.fn(() => pullChain),
  limit: jest.fn(() => pullChain),
  overrideTypes: () => mockPull(),
};
const mockFrom = jest.fn((_table: string) => ({ upsert: mockUpsert, select: () => pullChain }));

jest.mock('./supabase', () => ({
  getSupabase: () => ({ from: (table: string) => mockFrom(table) }),
}));

const pendingRow = {
  id: 'a',
  amount_paise: 1250,
  description: 'Lunch',
  created_at: '2026-01-01T00:00:00.000Z',
  updated_at: '2026-01-01T00:00:00.000Z',
  deleted_at: null,
};

// pages: successive results for each read of pending rows, then empty. The first read of every
// pass looks for rows owned by another account; none here unless a test queues them itself.
// changes: rows the UPDATE reports as changed.
function fakeDb(pages: unknown[][], changes = 1) {
  const getAllAsync = jest.fn();
  getAllAsync.mockResolvedValueOnce([]);
  pages.forEach((page) => getAllAsync.mockResolvedValueOnce(page));
  getAllAsync.mockResolvedValue([]);
  const runAsync = jest.fn().mockResolvedValue({ changes, lastInsertRowId: 0 });
  const withTransactionAsync = jest.fn((task: () => Promise<void>) => task());
  const db = { getAllAsync, runAsync, withTransactionAsync } as unknown as SQLiteDatabase;
  return { db, runAsync, getAllAsync };
}

beforeEach(() => {
  jest.clearAllMocks();
  mockUpsert.mockResolvedValue({ error: null });
  // Failure paths warn by design; keep the test output readable.
  jest.spyOn(console, 'warn').mockImplementation(() => {});
});

afterEach(() => jest.restoreAllMocks());

describe('syncPendingExpenses', () => {
  it('upserts pending rows with the signed-in user id and marks them synced', async () => {
    const { db, runAsync } = fakeDb([[pendingRow]]);

    await syncPendingExpenses(db, 'user-1');

    expect(mockFrom).toHaveBeenCalledWith('expenses');
    expect(mockUpsert).toHaveBeenCalledWith(
      [
        {
          id: 'a',
          user_id: 'user-1',
          amount_paise: 1250,
          description: 'Lunch',
          created_at: pendingRow.created_at,
          updated_at: pendingRow.updated_at,
          deleted_at: null,
        },
      ],
      { onConflict: 'id' },
    );
    expect(runAsync).toHaveBeenCalledWith(
      expect.stringContaining("sync_status = 'synced'"),
      'user-1',
      'a',
      pendingRow.updated_at,
    );
  });

  it('leaves rows pending when the upsert fails', async () => {
    mockUpsert.mockResolvedValue({ error: { message: 'offline' } });
    const { db, runAsync } = fakeDb([[pendingRow]]);

    await syncPendingExpenses(db, 'user-1');

    expect(runAsync).not.toHaveBeenCalled();
    expect(isSyncFailing()).toBe(true);
  });

  it('does not report being offline as an error, but still flags the failure', async () => {
    // postgrest-js gives code '' when no response came back at all (offline, timeout).
    mockUpsert.mockResolvedValue({ error: { message: 'TypeError: Network request failed', code: '' } });
    const { db } = fakeDb([[pendingRow]]);

    await syncPendingExpenses(db, 'user-1');

    expect(mockReportError).not.toHaveBeenCalled();
    expect(isSyncFailing()).toBe(true);
  });

  it('reports a failure the server answered with, by code only', async () => {
    mockUpsert.mockResolvedValue({ error: { message: 'row "Lunch" violates policy', code: '42501' } });
    const { db } = fakeDb([[pendingRow]]);

    await syncPendingExpenses(db, 'user-1');

    expect(mockReportError).toHaveBeenCalledTimes(1);
    expect(String(mockReportError.mock.calls[0][0])).toBe('Error: Expense sync failed (42501)');
  });

  it('clears the failing flag once a pass succeeds', async () => {
    const { db } = fakeDb([[pendingRow]]);

    await syncPendingExpenses(db, 'user-1');

    expect(isSyncFailing()).toBe(false);
  });

  it('tells the UI after an upload, but not after a pass with nothing to send', async () => {
    const listener = jest.fn();
    const unsubscribe = subscribeSyncStatus(listener);
    const before = uploadCount();

    await syncPendingExpenses(fakeDb([[pendingRow]]).db, 'user-1');
    expect(uploadCount()).toBe(before + 1);
    expect(listener).toHaveBeenCalledTimes(1);

    await syncPendingExpenses(fakeDb([]).db, 'user-1');
    expect(uploadCount()).toBe(before + 1);
    expect(listener).toHaveBeenCalledTimes(1);
    unsubscribe();
  });

  it('sends more than one batch when there are over 100 pending rows', async () => {
    const rows = Array.from({ length: 101 }, (_, i) => ({ ...pendingRow, id: `r${i}` }));
    const { db } = fakeDb([rows.slice(0, 100), rows.slice(100)]);

    await syncPendingExpenses(db, 'user-1');

    expect(mockUpsert).toHaveBeenCalledTimes(2);
    expect(mockUpsert.mock.calls[0][0]).toHaveLength(100);
    expect(mockUpsert.mock.calls[1][0]).toHaveLength(1);
  });

  it('stops instead of looping when no row can be marked synced', async () => {
    // Every row changed mid-sync, so the guarded UPDATE matches nothing.
    const { db, getAllAsync } = fakeDb([], 0);
    getAllAsync.mockResolvedValue([pendingRow]);

    await syncPendingExpenses(db, 'user-1');

    expect(mockUpsert).toHaveBeenCalledTimes(1);
  });
});

describe('restoreExpenses', () => {
  const remote = {
    id: 'r1',
    amount_paise: '2500',
    description: null,
    created_at: '2026-01-01T05:30:00+00:00',
    updated_at: '2026-01-02T00:00:00+00:00',
    deleted_at: null,
    synced_at: '2026-01-03T00:00:00+00:00',
  };

  async function restoreDb() {
    const { raw, db } = memoryDb();
    await migrateDbIfNeeded(db);
    return { raw, db };
  }

  it('writes remote rows locally with normalised timestamps and returns how many changed', async () => {
    mockPull.mockResolvedValue({ data: [remote], error: null });
    const { raw, db } = await restoreDb();

    expect(await restoreExpenses(db, 'user-1')).toBe(1);

    expect(raw.prepare('SELECT * FROM expenses').all()).toEqual([
      {
        id: 'r1',
        amount_paise: 2500,
        description: '',
        created_at: '2026-01-01T05:30:00.000Z',
        updated_at: '2026-01-02T00:00:00.000Z',
        deleted_at: null,
        sync_status: 'synced',
        owner: 'user-1',
      },
    ]);
    expect(pullChain.gte).not.toHaveBeenCalled(); // empty phone: fetch everything
  });

  it('continues from where the last restore got to in server time, with a small overlap', async () => {
    mockPull.mockResolvedValue({ data: [remote], error: null });
    const { db } = await restoreDb();
    await restoreExpenses(db, 'user-1');

    expect(await restoreExpenses(db, 'user-1')).toBe(0); // the same row again changes nothing

    expect(pullChain.gte).toHaveBeenCalledWith('synced_at', '2026-01-02T23:55:00.000Z');
  });

  it('never rejects: a failed fetch returns 0 and changes nothing', async () => {
    mockPull.mockResolvedValue({ data: null, error: { code: '500', message: 'down' } });
    const { raw, db } = await restoreDb();

    expect(await restoreExpenses(db, 'user-1')).toBe(0);
    expect(raw.prepare('SELECT * FROM expenses').all()).toEqual([]);
    expect(raw.prepare('SELECT * FROM sync_cursors').all()).toEqual([]);
  });

  it('pages by (synced_at, id) so a full page is followed by the rows after its last one', async () => {
    const page = Array.from({ length: 1000 }, (_, i) => ({ ...remote, id: `r${i}` }));
    mockPull
      .mockResolvedValueOnce({ data: page, error: null })
      .mockResolvedValueOnce({ data: [], error: null });
    const { db } = await restoreDb();

    await restoreExpenses(db, 'user-1');

    expect(mockPull).toHaveBeenCalledTimes(2);
    expect(pullChain.or).toHaveBeenCalledWith(expect.stringContaining('id.gt.r999'));
  });
});

// The real SQL end to end: a date moved on the phone must reach Supabase, and a stale cloud copy
// must never move it back.
describe('moving an expense to the previous day', () => {
  const created = '2026-12-13T10:00:00.000Z';
  const moved = (() => {
    const d = new Date(created);
    d.setDate(d.getDate() - 1);
    return d.toISOString();
  })();

  async function syncedExpense() {
    const { raw, db } = memoryDb();
    await migrateDbIfNeeded(db);
    raw
      .prepare(
        `INSERT INTO expenses (id, amount_paise, description, created_at, updated_at, sync_status, owner)
         VALUES ('a', 20000, '', ?, ?, 'synced', 'user-1')`,
      )
      .run(created, created);
    return { raw, db };
  }

  it('is pushed to Supabase with the new date and then marked synced', async () => {
    const { raw, db } = await syncedExpense();

    await moveExpenseToPreviousDay(db, 'a');
    await syncPendingExpenses(db, 'user-1');

    expect(mockUpsert).toHaveBeenCalledWith(
      [expect.objectContaining({ id: 'a', user_id: 'user-1', created_at: moved })],
      { onConflict: 'id' },
    );
    expect(raw.prepare(`SELECT sync_status FROM expenses WHERE id = 'a'`).get()).toEqual({
      sync_status: 'synced',
    });
  });

  it('is not undone by a restore that still holds the old cloud copy', async () => {
    const { raw, db } = await syncedExpense();
    await moveExpenseToPreviousDay(db, 'a');
    mockPull.mockResolvedValue({
      data: [
        {
          id: 'a',
          amount_paise: 20000,
          description: '',
          created_at: created,
          updated_at: created,
          deleted_at: null,
          synced_at: created,
        },
      ],
      error: null,
    });

    await restoreExpenses(db, 'user-1');

    expect(raw.prepare(`SELECT created_at FROM expenses WHERE id = 'a'`).get()).toEqual({
      created_at: moved,
    });
  });
});
