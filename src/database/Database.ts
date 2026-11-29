import * as SQLite from 'expo-sqlite';
import { schema } from './Schema';

let database: Promise<SQLite.SQLiteDatabase> | undefined;

export class DatabaseVersionError extends Error {}

async function openDatabase() {
  let db: SQLite.SQLiteDatabase | undefined;
  try {
    db = await SQLite.openDatabaseAsync('inder.db');
    const version = await db.getFirstAsync<{ user_version: number }>('PRAGMA user_version');
    if (version && version.user_version > 1) {
      throw new DatabaseVersionError('Database dibuat oleh versi aplikasi yang lebih baru. Perbarui InDer untuk membukanya.');
    }
    await db.execAsync('PRAGMA foreign_keys = ON; PRAGMA journal_mode = WAL;');
    if (!version?.user_version) {
      const connection = db;
      await connection.withTransactionAsync(async () => { await connection.execAsync(schema); });
    }
    return db;
  } catch (error) {
    try { await db?.closeAsync(); } catch { /* Keep the original initialization failure. */ }
    database = undefined;
    if (error instanceof DatabaseVersionError) throw error;
    throw new Error('Database gagal dibuka. Silakan coba lagi.');
  }
}

export function getDatabase() {
  database ??= openDatabase();
  return database;
}
