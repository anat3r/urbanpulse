import * as SQLite from 'expo-sqlite';
import { TRANSIT_SCHEMA } from './transitSchema';

const DATABASE_NAME = 'stop-scout.db';

let databasePromise: Promise<SQLite.SQLiteDatabase> | undefined;

async function openAndInitialize(): Promise<SQLite.SQLiteDatabase> {
  const database = await SQLite.openDatabaseAsync(DATABASE_NAME);

  await database.execAsync(`
    PRAGMA journal_mode = WAL;
    PRAGMA foreign_keys = ON;
    PRAGMA busy_timeout = 5000;
    CREATE TABLE IF NOT EXISTS users (
      id TEXT PRIMARY KEY NOT NULL,
      username TEXT NOT NULL UNIQUE COLLATE NOCASE,
      password_hash TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS stops (
      stop_id INTEGER PRIMARY KEY NOT NULL,
      stop_name TEXT NOT NULL,
      stop_lat REAL NOT NULL,
      stop_lon REAL NOT NULL,
      stop_accuracy REAL,
      stop_desc TEXT,
      stop_type TEXT,
      zone_name TEXT,
      is_active INTEGER NOT NULL DEFAULT 1
    );
    CREATE TABLE IF NOT EXISTS favorites (
      user_id TEXT NOT NULL,
      stop_id INTEGER NOT NULL,
      note TEXT NOT NULL DEFAULT '',
      PRIMARY KEY (user_id, stop_id),
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
      FOREIGN KEY (stop_id) REFERENCES stops(stop_id) ON DELETE CASCADE
    );
    CREATE INDEX IF NOT EXISTS idx_stops_coordinates ON stops(stop_lat, stop_lon);
  `);

  const stopColumns = await database.getAllAsync<{ name: string }>('PRAGMA table_info(stops)');
  const names = new Set(stopColumns.map((column) => column.name));
  if (!names.has('stop_type')) await database.execAsync('ALTER TABLE stops ADD COLUMN stop_type TEXT');
  if (!names.has('zone_name')) await database.execAsync('ALTER TABLE stops ADD COLUMN zone_name TEXT');

  await database.execAsync(TRANSIT_SCHEMA);
  return database;
}

export function getDatabase(): Promise<SQLite.SQLiteDatabase> {
  if (!databasePromise) {
    databasePromise = openAndInitialize().catch((error: unknown) => {
      databasePromise = undefined;
      throw error;
    });
  }
  return databasePromise;
}

let writeTail: Promise<void> = Promise.resolve();

export function queueDatabaseWrite<T>(operation: (db: SQLite.SQLiteDatabase) => Promise<T>): Promise<T> {
  const write = writeTail.then(async () => operation(await getDatabase()));
  writeTail = write.then(() => undefined, () => undefined);
  return write;
}
