import type { SQLiteDatabase } from 'expo-sqlite';

const DATABASE_VERSION = 3;

export async function migrateDbIfNeeded(db: SQLiteDatabase) {
  await db.execAsync('PRAGMA journal_mode = WAL');

  const row = await db.getFirstAsync<{ user_version: number }>('PRAGMA user_version');
  const currentVersion = row?.user_version ?? 0;
  if (currentVersion >= DATABASE_VERSION) return;

  await db.withTransactionAsync(async () => {
    if (currentVersion < 1) {
      await db.execAsync(`
        CREATE TABLE expenses (
          id TEXT PRIMARY KEY NOT NULL,
          amount_paise INTEGER NOT NULL CHECK (amount_paise > 0),
          description TEXT NOT NULL DEFAULT '',
          created_at TEXT NOT NULL,
          updated_at TEXT NOT NULL,
          deleted_at TEXT,
          sync_status TEXT NOT NULL DEFAULT 'pending'
            CHECK (sync_status IN ('pending', 'synced'))
        );
        CREATE INDEX expenses_created_at_idx ON expenses (created_at);
      `);
    }

    if (currentVersion < 2) {
      // Which account a row was last backed up under. Rows from before accounts existed
      // may sit in the cloud under a throwaway anonymous user, so they are marked 'legacy' and re-keyed on sign-in.
      await db.execAsync(`
        ALTER TABLE expenses ADD COLUMN owner TEXT;
        UPDATE expenses SET owner = 'legacy';
      `);
    }

    if (currentVersion < 3) {
      // sync_cursors: how far each account's restore has read, in server time.
      // expense_ids: the id an expense has under each account it was backed up to. `origin` ties those
      // ids together; synced_version is the updated_at that was in the cloud when the account was left.
      await db.execAsync(`
        CREATE TABLE sync_cursors (
          user_id TEXT PRIMARY KEY NOT NULL,
          synced_at TEXT NOT NULL
        );
        CREATE TABLE expense_ids (
          id TEXT PRIMARY KEY NOT NULL,
          origin TEXT NOT NULL,
          owner TEXT NOT NULL,
          synced_version TEXT,
          UNIQUE (origin, owner)
        );
      `);
    }

    await db.execAsync(`PRAGMA user_version = ${DATABASE_VERSION}`);
  });
}
