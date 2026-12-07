import type { SQLiteDatabase } from 'expo-sqlite';

import { isSyncFailing, syncPendingExpenses } from './sync';

const mockUpsert = jest.fn();
const mockFrom = jest.fn((_table: string) => ({ upsert: mockUpsert }));

jest.mock('./supabase', () => ({
  supabase: { from: (table: string) => mockFrom(table) },
}));

const pendingRow = {
  id: 'a',
  amount_paise: 1250,
  description: 'Lunch',
  created_at: '2026-01-01T00:00:00.000Z',
  updated_at: '2026-01-01T00:00:00.000Z',
  deleted_at: null,
};

// pages: successive results for each read of pending rows, then empty.
// changes: rows the UPDATE reports as changed.
function fakeDb(pages: unknown[][], changes = 1) {
  const getAllAsync = jest.fn();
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
});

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

  it('clears the failing flag once a pass succeeds', async () => {
    const { db } = fakeDb([[pendingRow]]);

    await syncPendingExpenses(db, 'user-1');

    expect(isSyncFailing()).toBe(false);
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
