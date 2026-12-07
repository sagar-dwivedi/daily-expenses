import type { SQLiteDatabase } from 'expo-sqlite'

import { syncPendingExpenses } from './sync'

const mockUpsert = jest.fn()
const mockFrom = jest.fn((_table: string) => ({ upsert: mockUpsert }))

jest.mock('../../utils/supabase', () => ({
  supabase: { from: (table: string) => mockFrom(table) },
}))

const pendingRow = {
  id: 'a',
  amount_paise: 1250,
  description: 'Lunch',
  created_at: '2026-01-01T00:00:00.000Z',
  updated_at: '2026-01-01T00:00:00.000Z',
  deleted_at: null,
}

function fakeDb(rows: unknown[]) {
  const runAsync = jest.fn().mockResolvedValue({ changes: 1, lastInsertRowId: 0 })
  const getAllAsync = jest
    .fn()
    .mockResolvedValueOnce(rows)
    .mockResolvedValue([])
  return { db: { getAllAsync, runAsync } as unknown as SQLiteDatabase, runAsync }
}

beforeEach(() => {
  jest.clearAllMocks()
  mockUpsert.mockResolvedValue({ error: null })
})

describe('syncPendingExpenses', () => {
  it('upserts pending rows with the signed-in user id and marks them synced', async () => {
    const { db, runAsync } = fakeDb([pendingRow])

    await syncPendingExpenses(db, 'user-1')

    expect(mockFrom).toHaveBeenCalledWith('expenses')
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
    )
    expect(runAsync).toHaveBeenCalledWith(
      expect.stringContaining("sync_status = 'synced'"),
      'a',
      pendingRow.updated_at,
    )
  })

  it('leaves rows pending when the upsert fails', async () => {
    mockUpsert.mockResolvedValue({ error: { message: 'offline' } })
    const { db, runAsync } = fakeDb([pendingRow])

    await syncPendingExpenses(db, 'user-1')

    expect(runAsync).not.toHaveBeenCalled()
  })
})
