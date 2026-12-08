import type { SQLiteDatabase } from 'expo-sqlite';

// Test helper: a real in-memory SQLite (Node's built-in) behind the few expo-sqlite methods the app
// uses, so tests run the app's actual SQL instead of checking strings in a mock. The project has no
// Node typings, so describe just what is used here.
type Statement = {
  get(...params: unknown[]): unknown;
  all(...params: unknown[]): unknown[];
  run(...params: unknown[]): { changes: number | bigint; lastInsertRowid: number | bigint };
};
export type Raw = { exec(sql: string): void; prepare(sql: string): Statement };

export function memoryDb(): { raw: Raw; db: SQLiteDatabase } {
  // eslint-disable-next-line @typescript-eslint/no-require-imports -- not importable as an ES module here
  const { DatabaseSync } = require('node:sqlite') as { DatabaseSync: new (path: string) => Raw };
  const raw = new DatabaseSync(':memory:');
  const db = {
    execAsync: async (sql: string) => raw.exec(sql),
    getFirstAsync: async (sql: string, ...params: unknown[]) => raw.prepare(sql).get(...params) ?? null,
    getAllAsync: async (sql: string, ...params: unknown[]) => raw.prepare(sql).all(...params),
    runAsync: async (sql: string, ...params: unknown[]) => {
      const result = raw.prepare(sql).run(...params);
      return { changes: Number(result.changes), lastInsertRowId: Number(result.lastInsertRowid) };
    },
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
