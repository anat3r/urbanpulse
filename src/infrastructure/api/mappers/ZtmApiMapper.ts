import { Departure } from '../../../domain/entities/Departure';
import { Stop } from '../../../domain/entities/Stop';
import { Coordinates } from '../../../domain/value-objects/Coordinates';
import { ZtmDepartureDto } from '../dto/ZtmDepartureDto';
import { ZtmStopDto } from '../dto/ZtmStopDto';

export class ZtmApiMapper {
  public static toStopEntity(dto: ZtmStopDto): Stop {
    const stopId = Number(dto.stopId);
    const coordinates = new Coordinates(Number(dto.stopLat), Number(dto.stopLon));
    const name = dto.stopName?.trim() || dto.stopDesc?.trim() || `Przystanek #${dto.stopId}`;

    const stopType = typeof dto.type === 'string' ? dto.type.trim().toUpperCase() || undefined : undefined;
    const zoneName = typeof dto.zoneName === 'string' ? dto.zoneName.trim() || undefined : undefined;
    return new Stop(stopId, name, coordinates, dto.stopDesc?.trim() || undefined, undefined, stopType, zoneName);
  }

  public static departureKey(dto: ZtmDepartureDto): string {
    // The API's id alone is not unique within a departures response.
    return JSON.stringify([
      dto.id ?? null,
      dto.routeId,
      dto.theoreticalTime,
      dto.trip ?? null,
      dto.headsign,
    ]);
  }

  public static toDepartureEntity(dto: ZtmDepartureDto, occurrence = 0): Departure {
    const key = ZtmApiMapper.departureKey(dto);
    const id = occurrence === 0 ? key : `${key}#${occurrence + 1}`;
    const publicRouteNumber = typeof dto.routeShortName === 'string' ? dto.routeShortName.trim() : '';

    return new Departure(
      id,
      publicRouteNumber || dto.routeId,
      dto.headsign.trim() || 'Brak kierunku',
      dto.theoreticalTime.trim(),
      dto.estimatedTime?.trim() || undefined,
      dto.delayInSeconds ?? null
    );
  }
}
