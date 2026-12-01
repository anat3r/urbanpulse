import bundledStops from '../api/data/stops.json';
import { ZtmApiMapper } from '../api/mappers/ZtmApiMapper';
import type { Stop } from '../../domain/entities/Stop';
import type { IStopRepository } from '../../domain/repositories/IStopRepository';
import type { GeoBoundingBox } from '../../domain/value-objects/GeoBoundingBox';
import type { SqliteStopRowDto } from './dto/SqliteStopRowDto';
import { getDatabase, queueDatabaseWrite } from './SqliteDatabase';
import { SqliteStopMapper } from './mappers/SqliteStopMapper';

const UPSERT_STOP = `
  INSERT INTO stops (stop_id, stop_name, stop_lat, stop_lon, stop_accuracy, stop_desc, stop_type, zone_name, is_active)
  VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
  ON CONFLICT(stop_id) DO UPDATE SET
    stop_name = excluded.stop_name,
    stop_lat = excluded.stop_lat,
    stop_lon = excluded.stop_lon,
    stop_accuracy = excluded.stop_accuracy,
    stop_desc = excluded.stop_desc,
    stop_type = COALESCE(excluded.stop_type, stops.stop_type),
    zone_name = COALESCE(excluded.zone_name, stops.zone_name),
    is_active = MAX(stops.is_active, excluded.is_active)
`;

export class SqliteStopRepository implements IStopRepository {
  private initialLoad?: Promise<void>;

  public initDatabase(): Promise<void> {
    this.initialLoad ??= this.seedIfEmpty().catch((error: unknown) => {
      this.initialLoad = undefined;
      throw error;
    });
    return this.initialLoad;
  }

  private async seedIfEmpty(): Promise<void> {
    const database = await getDatabase();
    const first = await database.getFirstAsync('SELECT stop_id FROM stops WHERE is_active = 1 LIMIT 1');
    if (!first) await this.saveStops(bundledStops.stops.map(ZtmApiMapper.toStopEntity));
  }

  public async getAllStops(): Promise<Stop[]> {
    const database = await getDatabase();
    const rows = await database.getAllAsync<SqliteStopRowDto>(
      'SELECT stop_id, stop_name, stop_lat, stop_lon, stop_accuracy, stop_desc, stop_type, zone_name FROM stops WHERE is_active = 1 ORDER BY stop_id'
    );
    return rows.map(SqliteStopMapper.toDomain);
  }

  public async saveStops(stops: Stop[]): Promise<void> {
    await queueDatabaseWrite((database) => database.withExclusiveTransactionAsync(async (transaction) => {
      await transaction.runAsync('UPDATE stops SET is_active = 0 WHERE is_active = 1');
      const statement = await transaction.prepareAsync(UPSERT_STOP);
      try {
        for (const stop of stops) {
          const row = SqliteStopMapper.toRow(stop);
          await statement.executeAsync(
            row.stop_id, row.stop_name, row.stop_lat, row.stop_lon, row.stop_accuracy,
            row.stop_desc, row.stop_type, row.zone_name, 1
          );
        }
      } finally {
        await statement.finalizeAsync();
      }
    }));
  }

  public async getStopsInBoundingBox(box: GeoBoundingBox): Promise<Stop[]> {
    const database = await getDatabase();
    const rows = await database.getAllAsync<SqliteStopRowDto>(
      `SELECT stop_id, stop_name, stop_lat, stop_lon, stop_accuracy, stop_desc, stop_type, zone_name
       FROM stops WHERE is_active = 1 AND stop_lat BETWEEN ? AND ? AND stop_lon BETWEEN ? AND ?
       ORDER BY stop_id`,
      box.minLat,
      box.maxLat,
      box.minLon,
      box.maxLon
    );
    return rows.map(SqliteStopMapper.toDomain);
  }

  public async getFavorites(userId: string): Promise<Stop[]> {
    const database = await getDatabase();
    const rows = await database.getAllAsync<SqliteStopRowDto>(
      `SELECT s.stop_id, s.stop_name, s.stop_lat, s.stop_lon, s.stop_accuracy, s.stop_desc,
              s.stop_type, s.zone_name, f.note
       FROM favorites AS f JOIN stops AS s ON s.stop_id = f.stop_id
       WHERE f.user_id = ? ORDER BY s.stop_name, s.stop_id`,
      userId
    );
    return rows.map(SqliteStopMapper.toDomain);
  }

  public async saveFavorite(userId: string, stop: Stop): Promise<void> {
    const database = await getDatabase();
    const row = SqliteStopMapper.toRow(stop);
    await database.withExclusiveTransactionAsync(async (transaction) => {
      const user = await transaction.getFirstAsync<{ id: string }>(
        'SELECT id FROM users WHERE id = ?',
        userId
      );
      if (!user) throw new Error('Użytkownik nie istnieje.');
      await transaction.runAsync(
        UPSERT_STOP,
        row.stop_id, row.stop_name, row.stop_lat, row.stop_lon, row.stop_accuracy, row.stop_desc,
        row.stop_type, row.zone_name, 0
      );
      await transaction.runAsync(
        `INSERT INTO favorites (user_id, stop_id, note) VALUES (?, ?, ?)
         ON CONFLICT(user_id, stop_id) DO UPDATE SET note = excluded.note`,
        userId,
        stop.stopId,
        stop.notes ?? ''
      );
    });
  }

  public async removeFavorite(userId: string, stopId: number): Promise<void> {
    const database = await getDatabase();
    await database.runAsync(
      'DELETE FROM favorites WHERE user_id = ? AND stop_id = ?',
      userId,
      stopId
    );
  }

  public async updateFavoriteNote(userId: string, stopId: number, note: string): Promise<void> {
    const database = await getDatabase();
    const result = await database.runAsync(
      'UPDATE favorites SET note = ? WHERE user_id = ? AND stop_id = ?',
      note,
      userId,
      stopId
    );
    if (result.changes === 0) throw new Error('Przystanek nie jest zapisany w ulubionych.');
  }
}
