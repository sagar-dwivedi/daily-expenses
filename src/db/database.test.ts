import { migrateDbIfNeeded } from './database';
import { memoryDb, type Raw } from './memoryDb';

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
