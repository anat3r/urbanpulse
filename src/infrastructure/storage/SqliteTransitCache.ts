import { Departure } from '../../domain/entities/Departure';
import type { TransitNotice } from '../../domain/entities/TransitNotice';
import type { Vehicle } from '../../domain/entities/Vehicle';
import type { ITransitCache, TransitSnapshot } from '../../domain/repositories/ITransitData';
import { Coordinates } from '../../domain/value-objects/Coordinates';
import type { GeoBoundingBox } from '../../domain/value-objects/GeoBoundingBox';
import { getDatabase, queueDatabaseWrite } from './SqliteDatabase';

interface VehicleRow {
  vehicle_id: number;
  vehicle_code: string;
  line: string;
  destination: string;
  latitude: number;
  longitude: number;
  delay_seconds: number | null;
  updated_at: number;
}

interface DepartureRecord {
  id: string;
  line: string;
  headsign: string;
  theoreticalTime: string;
  estimatedTime?: string;
  delaySeconds: number;
}

interface CachedPayload {
  updated_at: number;
  payload: string;
}

type ViewportRow = ({ snapshot_at: number } & VehicleRow) | { snapshot_at: number; vehicle_id: null };

function toVehicle(row: VehicleRow): Vehicle {
  return {
    id: row.vehicle_id, code: row.vehicle_code, line: row.line, destination: row.destination,
    coordinates: new Coordinates(row.latitude, row.longitude),
    delaySeconds: row.delay_seconds, updatedAt: row.updated_at,
  };
}

export class SqliteTransitCache implements ITransitCache {
  async saveVehicles(snapshot: TransitSnapshot<Vehicle>): Promise<void> {
    await queueDatabaseWrite((db) => db.withExclusiveTransactionAsync(async (transaction) => {
      const current = await transaction.getFirstAsync<{ updated_at: number }>(
        "SELECT updated_at FROM transit_snapshots WHERE feed = 'vehicles'"
      );
      if (current && current.updated_at >= snapshot.updatedAt) return;
      await transaction.execAsync('DELETE FROM vehicles');
      const insert = await transaction.prepareAsync(
        `INSERT INTO vehicles (vehicle_id, vehicle_code, line, destination, latitude, longitude, delay_seconds, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
      );
      try {
        for (const vehicle of snapshot.items) {
          await insert.executeAsync(
            vehicle.id, vehicle.code, vehicle.line, vehicle.destination, vehicle.coordinates.latitude,
            vehicle.coordinates.longitude, vehicle.delaySeconds, vehicle.updatedAt
          );
        }
      } finally {
        await insert.finalizeAsync();
      }
      await transaction.runAsync(
        `INSERT INTO transit_snapshots (feed, updated_at) VALUES ('vehicles', ?)
         ON CONFLICT(feed) DO UPDATE SET updated_at = excluded.updated_at`,
        snapshot.updatedAt
      );
    }));
  }

  async vehiclesIn(box: GeoBoundingBox): Promise<TransitSnapshot<Vehicle> | null> {
    const db = await getDatabase();
    const rows = await db.getAllAsync<ViewportRow>(
      `SELECT snapshot.updated_at AS snapshot_at, vehicles.*
       FROM transit_snapshots AS snapshot
       LEFT JOIN vehicles ON latitude BETWEEN ? AND ? AND longitude BETWEEN ? AND ?
       WHERE snapshot.feed = 'vehicles'`,
      box.minLat, box.maxLat, box.minLon, box.maxLon
    );
    if (!rows.length) return null;
    return {
      updatedAt: rows[0].snapshot_at,
      items: rows.flatMap((row) => row.vehicle_id === null ? [] : [toVehicle(row)]),
    };
  }

  async findVehicle(id: number): Promise<Vehicle | null> {
    const db = await getDatabase();
    const row = await db.getFirstAsync<VehicleRow>('SELECT * FROM vehicles WHERE vehicle_id = ?', id);
    return row ? toVehicle(row) : null;
  }

  async saveNotices(snapshot: TransitSnapshot<TransitNotice>): Promise<void> {
    await queueDatabaseWrite(async (db) => {
      await db.runAsync(
        `INSERT INTO transit_snapshots (feed, updated_at, payload) VALUES ('notices', ?, ?)
         ON CONFLICT(feed) DO UPDATE SET updated_at = excluded.updated_at, payload = excluded.payload
         WHERE excluded.updated_at >= transit_snapshots.updated_at`,
        snapshot.updatedAt, JSON.stringify(snapshot.items)
      );
    });
  }

  async readNotices(): Promise<TransitSnapshot<TransitNotice> | null> {
    const db = await getDatabase();
    const cached = await db.getFirstAsync<CachedPayload>(
      "SELECT updated_at, payload FROM transit_snapshots WHERE feed = 'notices'"
    );
    return cached ? { updatedAt: cached.updated_at, items: JSON.parse(cached.payload) as TransitNotice[] } : null;
  }

  async saveDepartures(stopId: number, snapshot: TransitSnapshot<Departure>): Promise<void> {
    const items: DepartureRecord[] = snapshot.items.map((item) => ({
      id: item.id, line: item.routeNumber.value, headsign: item.headsign, theoreticalTime: item.theoreticalTime,
      estimatedTime: item.estimatedTime, delaySeconds: item.delay.seconds,
    }));
    await queueDatabaseWrite(async (db) => {
      await db.runAsync(
        `INSERT INTO departure_cache (stop_id, updated_at, payload) VALUES (?, ?, ?)
         ON CONFLICT(stop_id) DO UPDATE SET updated_at = excluded.updated_at, payload = excluded.payload
         WHERE excluded.updated_at >= departure_cache.updated_at`,
        stopId, snapshot.updatedAt, JSON.stringify(items)
      );
    });
  }

  async readDepartures(stopId: number): Promise<TransitSnapshot<Departure> | null> {
    const db = await getDatabase();
    const cached = await db.getFirstAsync<CachedPayload>(
      'SELECT updated_at, payload FROM departure_cache WHERE stop_id = ?',
      stopId
    );
    if (!cached) return null;
    const records = JSON.parse(cached.payload) as DepartureRecord[];
    return {
      updatedAt: cached.updated_at,
      items: records.map((row) => new Departure(
        row.id, row.line, row.headsign, row.theoreticalTime, row.estimatedTime, row.delaySeconds
      )),
    };
  }
}
