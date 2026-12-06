import { Stop } from '../../../domain/entities/Stop';
import { Coordinates } from '../../../domain/value-objects/Coordinates';
import type { SqliteStopRowDto } from '../dto/SqliteStopRowDto';

export class SqliteStopMapper {
  public static toDomain(row: SqliteStopRowDto): Stop {
    return new Stop(
      row.stop_id,
      row.stop_name,
      new Coordinates(row.stop_lat, row.stop_lon, row.stop_accuracy),
      row.stop_desc ?? undefined,
      row.note ?? undefined,
      row.stop_type ?? undefined,
      row.zone_name ?? undefined
    );
  }

  public static toRow(stop: Stop): Omit<SqliteStopRowDto, 'note'> {
    return {
      stop_id: stop.stopId,
      stop_name: stop.stopName,
      stop_lat: stop.coordinates.latitude,
      stop_lon: stop.coordinates.longitude,
      stop_accuracy: stop.coordinates.accuracy,
      stop_desc: stop.stopDesc ?? null,
      stop_type: stop.stopType ?? null,
      zone_name: stop.zoneName ?? null,
    };
  }
}
