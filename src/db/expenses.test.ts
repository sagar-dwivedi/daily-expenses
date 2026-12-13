import type { SQLiteDatabase } from 'expo-sqlite';

import {
  addExpense,
  deleteExpense,
  listExpensesBetween,
  moveExpenseToPreviousDay,
  restoreExpense,
  setExpenseCreatedAt,
} from './expenses';

jest.mock('expo-crypto', () => ({ randomUUID: () => 'test-uuid' }));

function fakeDb(overrides: Partial<Record<'runAsync' | 'getAllAsync', jest.Mock>> = {}) {
  return {
    runAsync: jest.fn().mockResolvedValue({ changes: 1, lastInsertRowId: 1 }),
    getAllAsync: jest.fn().mockResolvedValue([]),
    ...overrides,
  } as unknown as SQLiteDatabase & {
    runAsync: jest.Mock;
    getAllAsync: jest.Mock;
  };
}

describe('addExpense', () => {
  it('rejects non-integer or non-positive amounts without writing', async () => {
    const db = fakeDb();

    await expect(addExpense(db, { amountPaise: 12.5 })).rejects.toThrow('positive whole number of paise');
    await expect(addExpense(db, { amountPaise: 0 })).rejects.toThrow('positive whole number of paise');
    expect(db.runAsync).not.toHaveBeenCalled();
  });

  it('inserts a pending row and returns the Expense shape', async () => {
    const db = fakeDb();

    const expense = await addExpense(db, { amountPaise: 1250, description: 'Lunch' });

    expect(expense).toEqual({
      id: 'test-uuid',
      amountPaise: 1250,
      description: 'Lunch',
      createdAt: expect.any(String),
      updatedAt: expect.any(String),
    });
    expect(db.runAsync.mock.calls[0][0]).toContain("'pending'");
  });
});

describe('listExpensesBetween', () => {
  it('maps snake_case rows to camelCase Expense objects', async () => {
    const db = fakeDb({
      getAllAsync: jest.fn().mockResolvedValue([
        {
          id: 'a',
          amount_paise: 500,
          description: 'Tea',
          created_at: '2026-01-01T00:00:00.000Z',
          updated_at: '2026-01-02T00:00:00.000Z',
        },
      ]),
    });

    expect(await listExpensesBetween(db, '2026-01-01T00:00:00.000Z', '2026-01-02T00:00:00.000Z')).toEqual([
      {
        id: 'a',
        amountPaise: 500,
        description: 'Tea',
        createdAt: '2026-01-01T00:00:00.000Z',
        updatedAt: '2026-01-02T00:00:00.000Z',
      },
    ]);
  });
});

describe('deleteExpense', () => {
  it('returns true when a row was soft-deleted', async () => {
    const db = fakeDb();

    expect(await deleteExpense(db, 'a')).toBe(true);
  });
});

describe('restoreExpense', () => {
  it('returns true when a soft-deleted row was restored', async () => {
    const db = fakeDb();

    expect(await restoreExpense(db, 'a')).toBe(true);
    expect(db.runAsync.mock.calls[0][0]).toContain('deleted_at = NULL');
  });

  it('returns false when the row is not deleted', async () => {
    const db = fakeDb({
      runAsync: jest.fn().mockResolvedValue({ changes: 0, lastInsertRowId: 0 }),
    });

    expect(await restoreExpense(db, 'a')).toBe(false);
  });
});

describe('moveExpenseToPreviousDay', () => {
  it('moves created_at back one local day, keeps the time, and marks the row pending', async () => {
    const created = new Date(2026, 11, 13, 15, 30); // 13 Dec, local
    const db = fakeDb();
    (db as unknown as { getFirstAsync: jest.Mock }).getFirstAsync = jest
      .fn()
      .mockResolvedValue({ created_at: created.toISOString() });

    expect(await moveExpenseToPreviousDay(db, 'a')).toBe(true);

    const [sql, newCreatedAt] = db.runAsync.mock.calls[0];
    expect(sql).toContain("sync_status = 'pending'");
    expect(new Date(newCreatedAt as string).getTime()).toBe(new Date(2026, 11, 12, 15, 30).getTime());
  });

  it('returns false without writing when the expense is missing or deleted', async () => {
    const db = fakeDb();
    (db as unknown as { getFirstAsync: jest.Mock }).getFirstAsync = jest.fn().mockResolvedValue(null);

    expect(await moveExpenseToPreviousDay(db, 'a')).toBe(false);
    expect(db.runAsync).not.toHaveBeenCalled();
  });
});

describe('setExpenseCreatedAt', () => {
  it('puts back the exact timestamp and marks the row pending so the undo syncs', async () => {
    const db = fakeDb();

    expect(await setExpenseCreatedAt(db, 'a', '2026-12-13T10:00:00.000Z')).toBe(true);

    const [sql, createdAt, , id] = db.runAsync.mock.calls[0];
    expect(sql).toContain("sync_status = 'pending'");
    expect([createdAt, id]).toEqual(['2026-12-13T10:00:00.000Z', 'a']);
  });
});
