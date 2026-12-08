import type { SQLiteDatabase } from 'expo-sqlite';

import { migrateDbIfNeeded } from './database';

// Node's built-in SQLite. The project has no Node typings, so describe just what is used here.
type Statement = { get(): unknown; all(): unknown[] };
type Raw = { exec(sql: string): void; prepare(sql: string): Statement };
const { DatabaseSync } = require('node:sqlite') as { DatabaseSync: new (path: string) => Raw };

// The real migration SQL, run on a real in-memory SQLite (Node's built-in) through the three
// methods the migration uses.
function memoryDb() {
  const raw = new DatabaseSync(':memory:');
  const db = {
    execAsync: async (sql: string) => raw.exec(sql),
    getFirstAsync: async (sql: string) => raw.prepare(sql).get() ?? null,
    withTransactionAsync: async (task: () => Promise<void>) => {
      raw.exec('BEGIN');
      try {
        await task();
        raw.exec('COMMIT');
      } catch (e) {
        raw.exec('ROLLBACK');
        throw e;
      }
    },
  } as unknown as SQLiteDatabase;
  return { raw, db };
}

const version = (raw: Raw) =>
  (raw.prepare('PRAGMA user_version').get() as { user_version: number }).user_version;

describe('migrateDbIfNeeded', () => {
  it('builds the current schema on a fresh database', async () => {
    const { raw, db } = memoryDb();

    await migrateDbIfNeeded(db);

    expect(version(raw)).toBe(2);
    const columns = raw
      .prepare('PRAGMA table_info(expenses)')
      .all()
      .map((c) => (c as { name: string }).name);
    expect(columns).toEqual(
      expect.arrayContaining([
        'id',
        'amount_paise',
        'description',
        'created_at',
        'updated_at',
        'deleted_at',
        'sync_status',
        'owner',
      ]),
    );
  });

  it('upgrades a version 1 database without losing rows, marking them for re-keying', async () => {
    const { raw, db } = memoryDb();
    raw.exec(`
      CREATE TABLE expenses (
        id TEXT PRIMARY KEY NOT NULL,
        amount_paise INTEGER NOT NULL CHECK (amount_paise > 0),
        description TEXT NOT NULL DEFAULT '',
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL,
        deleted_at TEXT,
        sync_status TEXT NOT NULL DEFAULT 'pending' CHECK (sync_status IN ('pending', 'synced'))
      );
      INSERT INTO expenses (id, amount_paise, created_at, updated_at, sync_status)
        VALUES ('a', 1000, '2026-01-01T00:00:00.000Z', '2026-01-01T00:00:00.000Z', 'synced'),
               ('b', 2000, '2026-01-02T00:00:00.000Z', '2026-01-02T00:00:00.000Z', 'pending');
      PRAGMA user_version = 1;
    `);

    await migrateDbIfNeeded(db);

    expect(version(raw)).toBe(2);
    expect(raw.prepare('SELECT id, owner FROM expenses ORDER BY id').all()).toEqual([
      { id: 'a', owner: 'legacy' },
      { id: 'b', owner: 'legacy' },
    ]);
  });

  it('does nothing when already current', async () => {
    const { raw, db } = memoryDb();
    await migrateDbIfNeeded(db);
    raw.exec(`INSERT INTO expenses (id, amount_paise, created_at, updated_at, owner)
              VALUES ('a', 500, '2026-01-01T00:00:00.000Z', '2026-01-01T00:00:00.000Z', 'user-1')`);

    await migrateDbIfNeeded(db);

    expect(raw.prepare('SELECT owner FROM expenses').all()).toEqual([{ owner: 'user-1' }]);
  });
});
