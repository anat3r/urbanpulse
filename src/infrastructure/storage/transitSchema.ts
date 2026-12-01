export const TRANSIT_SCHEMA = `
  CREATE TABLE IF NOT EXISTS transit_snapshots (
    feed TEXT PRIMARY KEY NOT NULL,
    updated_at INTEGER NOT NULL,
    payload TEXT
  );
  CREATE TABLE IF NOT EXISTS vehicles (
    vehicle_id INTEGER PRIMARY KEY NOT NULL,
    vehicle_code TEXT NOT NULL,
    line TEXT NOT NULL,
    destination TEXT NOT NULL,
    latitude REAL NOT NULL,
    longitude REAL NOT NULL,
    delay_seconds REAL,
    updated_at INTEGER NOT NULL
  );
  CREATE INDEX IF NOT EXISTS idx_vehicles_bounds ON vehicles(latitude, longitude);
  CREATE TABLE IF NOT EXISTS departure_cache (
    stop_id INTEGER PRIMARY KEY NOT NULL,
    updated_at INTEGER NOT NULL,
    payload TEXT NOT NULL,
    FOREIGN KEY (stop_id) REFERENCES stops(stop_id) ON DELETE CASCADE
  );
  CREATE TABLE IF NOT EXISTS incidents (
    id TEXT PRIMARY KEY NOT NULL,
    author_id TEXT NOT NULL,
    target_kind TEXT NOT NULL CHECK (target_kind IN ('stop', 'vehicle')),
    target_id INTEGER NOT NULL CHECK (target_id > 0),
    target_label TEXT NOT NULL,
    type TEXT NOT NULL CHECK (type IN ('BREAKDOWN', 'DELAY', 'CROWDING')),
    description TEXT NOT NULL CHECK (length(trim(description)) BETWEEN 1 AND 500),
    created_at INTEGER NOT NULL,
    FOREIGN KEY (author_id) REFERENCES users(id) ON DELETE CASCADE
  );
  CREATE INDEX IF NOT EXISTS idx_incidents_author_time ON incidents(author_id, created_at DESC);
`;
