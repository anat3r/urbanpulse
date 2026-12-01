import { Departure } from '../../domain/entities/Departure';
import { Stop } from '../../domain/entities/Stop';
import { IZtmApiRepository } from '../../domain/repositories/IZtmApiRepository';
import { ZtmDepartureDto } from './dto/ZtmDepartureDto';
import { ZtmStopDto } from './dto/ZtmStopDto';
import { ZtmApiMapper } from './mappers/ZtmApiMapper';

const STOPS_URL =
  'https://ckan.multimediagdansk.pl/dataset/c24aa637-3619-4dc2-a171-a23eec8f2172/resource/4c4025f0-01bf-41f7-a39f-d156d201b82b/download/stops.json';
const DEPARTURES_URL = 'https://ckan2.multimediagdansk.pl/departures';

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isNumberOrString(value: unknown): value is number | string {
  return typeof value === 'number' || typeof value === 'string';
}

function isStopDto(value: unknown): value is ZtmStopDto {
  return isRecord(value) &&
    isNumberOrString(value.stopId) &&
    isNumberOrString(value.stopLat) &&
    isNumberOrString(value.stopLon) &&
    (typeof value.stopName === 'string' || value.stopName === null) &&
    (typeof value.stopDesc === 'string' || value.stopDesc === null);
}

function isDepartureDto(value: unknown): value is ZtmDepartureDto {
  return isRecord(value) &&
    (value.id === undefined || typeof value.id === 'string') &&
    isNumberOrString(value.routeId) &&
    typeof value.headsign === 'string' &&
    typeof value.theoreticalTime === 'string' && value.theoreticalTime.trim().length > 0 &&
    (value.estimatedTime === undefined || value.estimatedTime === null ||
      typeof value.estimatedTime === 'string') &&
    (value.delayInSeconds === undefined || value.delayInSeconds === null ||
      (typeof value.delayInSeconds === 'number' && Number.isFinite(value.delayInSeconds))) &&
    (value.trip === undefined || value.trip === null || isNumberOrString(value.trip));
}

export class ZtmApiClient implements IZtmApiRepository {
  public async fetchStopsFromApi(): Promise<Stop[]> {
    const json = await this.requestJson(STOPS_URL, 'przystanków');
    if (!isRecord(json)) throw new Error('Nieprawidłowy format listy przystanków ZTM.');

    // The feed includes future snapshots; its first date key is the current one.
    const dateKey = Object.keys(json).find((key) => /^\d{4}-\d{2}-\d{2}$/.test(key));
    const snapshot = dateKey === undefined ? undefined : json[dateKey];
    if (!isRecord(snapshot) || !Array.isArray(snapshot.stops)) {
      throw new Error('Brak tablicy przystanków w odpowiedzi ZTM.');
    }

    const stops: Stop[] = [];
    let rejected = 0;
    for (const rawStop of snapshot.stops) {
      if (!isStopDto(rawStop)) {
        rejected++;
        continue;
      }
      try {
        stops.push(ZtmApiMapper.toStopEntity(rawStop));
      } catch {
        rejected++;
      }
    }
    this.reportRejected('przystanków', rejected, snapshot.stops.length);
    return stops;
  }

  public async fetchDepartures(stopId: number): Promise<Departure[]> {
    if (!Number.isSafeInteger(stopId) || stopId <= 0) {
      throw new Error(`Nieprawidłowy identyfikator przystanku: ${stopId}`);
    }

    const json = await this.requestJson(`${DEPARTURES_URL}?stopId=${stopId}`, 'odjazdów');
    if (!isRecord(json) || !Array.isArray(json.departures)) {
      throw new Error('Brak tablicy odjazdów w odpowiedzi ZTM.');
    }

    const departures: Departure[] = [];
    const occurrences = new Map<string, number>();
    let rejected = 0;
    for (const rawDeparture of json.departures) {
      if (!isDepartureDto(rawDeparture)) {
        rejected++;
        continue;
      }
      try {
        const key = ZtmApiMapper.departureKey(rawDeparture);
        const occurrence = occurrences.get(key) ?? 0;
        departures.push(ZtmApiMapper.toDepartureEntity(rawDeparture, occurrence));
        occurrences.set(key, occurrence + 1);
      } catch {
        rejected++;
      }
    }
    this.reportRejected('odjazdów', rejected, json.departures.length);
    return departures;
  }

  private async requestJson(url: string, label: string): Promise<unknown> {
    let response: Response;
    try {
      response = await fetch(url);
    } catch (cause) {
      throw new Error(`Błąd sieci podczas pobierania ${label} ZTM.`, { cause });
    }
    if (!response.ok) {
      throw new Error(`Błąd HTTP podczas pobierania ${label} ZTM: ${response.status}.`);
    }
    try {
      return await response.json();
    } catch (cause) {
      throw new Error(`Nieprawidłowy JSON podczas pobierania ${label} ZTM.`, { cause });
    }
  }

  private reportRejected(label: string, rejected: number, total: number): void {
    if (rejected > 0) console.warn(`ZTM: pominięto ${rejected} z ${total} rekordów ${label}.`);
    if (total > 0 && rejected === total) {
      throw new Error(`Żaden rekord ${label} ZTM nie ma prawidłowego formatu.`);
    }
  }
}
