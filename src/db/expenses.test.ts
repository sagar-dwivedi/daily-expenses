import type { SQLiteDatabase } from 'expo-sqlite'

import { addExpense, deleteExpense, listExpenses, updateExpense } from './expenses'

jest.mock('expo-crypto', () => ({ randomUUID: () => 'test-uuid' }))

function fakeDb(overrides: Partial<Record<'runAsync' | 'getAllAsync', jest.Mock>> = {}) {
  return {
    runAsync: jest.fn().mockResolvedValue({ changes: 1, lastInsertRowId: 1 }),
    getAllAsync: jest.fn().mockResolvedValue([]),
    ...overrides,
  } as unknown as SQLiteDatabase & {
    runAsync: jest.Mock
    getAllAsync: jest.Mock
  }
}

describe('addExpense', () => {
  it('rejects non-integer or non-positive amounts without writing', async () => {
    const db = fakeDb()

    await expect(addExpense(db, { amountPaise: 12.5 })).rejects.toThrow(
      'positive whole number of paise',
    )
    await expect(addExpense(db, { amountPaise: 0 })).rejects.toThrow(
      'positive whole number of paise',
    )
    expect(db.runAsync).not.toHaveBeenCalled()
  })

  it('inserts a pending row and returns the Expense shape', async () => {
    const db = fakeDb()

    const expense = await addExpense(db, { amountPaise: 1250, description: 'Lunch' })

    expect(expense).toEqual({
      id: 'test-uuid',
      amountPaise: 1250,
      description: 'Lunch',
      createdAt: expect.any(String),
      updatedAt: expect.any(String),
    })
    expect(db.runAsync.mock.calls[0][0]).toContain("'pending'")
  })
})

describe('listExpenses', () => {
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
    })

    expect(await listExpenses(db)).toEqual([
      {
        id: 'a',
        amountPaise: 500,
        description: 'Tea',
        createdAt: '2026-01-01T00:00:00.000Z',
        updatedAt: '2026-01-02T00:00:00.000Z',
      },
    ])
  })
})

describe('updateExpense', () => {
  it('returns false when no row matched', async () => {
    const db = fakeDb({
      runAsync: jest.fn().mockResolvedValue({ changes: 0, lastInsertRowId: 0 }),
    })

    expect(await updateExpense(db, 'missing', { amountPaise: 100, description: '' })).toBe(false)
  })
})

describe('deleteExpense', () => {
  it('returns true when a row was soft-deleted', async () => {
    const db = fakeDb()

    expect(await deleteExpense(db, 'a')).toBe(true)
  })
})
