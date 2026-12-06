import type { TransitNotice } from '../../domain/entities/TransitNotice';
import type { Vehicle } from '../../domain/entities/Vehicle';
import type { ITransitSource, TransitSnapshot } from '../../domain/repositories/ITransitData';
import { Coordinates } from '../../domain/value-objects/Coordinates';
import { RouteNumber } from '../../domain/value-objects/RouteNumber';
import { requestJson } from './requestJson';

export const VEHICLES_URL = 'https://ckan2.multimediagdansk.pl/gpsPositions?v=2';
export const NOTICES_URL = 'https://files.cloudgdansk.pl/d/otwarte-dane/ztm/bsk.json?v=2';

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

export function parseZtmInstant(value: unknown): number | null {
  if (typeof value !== 'string') return null;
  const match = /^(\d{4}-\d{2}-\d{2})[T ](\d{2}:\d{2}:\d{2})(\.\d{1,3})?(Z|[+-]\d{2}:\d{2})?$/.exec(value.trim());
  if (!match) return null;
  const iso = `${match[1]}T${match[2]}`;
  // CKAN data times are UTC. Older resources omit the UTC designator.
  const neutral = Date.parse(`${iso}Z`);
  if (!Number.isFinite(neutral) || new Date(neutral).toISOString().slice(0, 19) !== iso) return null;
  const parsed = Date.parse(`${iso}${match[3] ?? ''}${match[4] ?? 'Z'}`);
  return Number.isFinite(parsed) ? parsed : null;
}

function cleanText(value: unknown): string {
  if (typeof value !== 'string') return '';
  const entities: Record<string, string> = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ' };
  return value
    .replace(/<(script|style)\b[^>]*>[\s\S]*?<\/\1>/gi, ' ')
    .replace(/<[^>]*>/g, ' ')
    .replace(/&(#x[\da-f]+|#\d+|[a-z]+);/gi, (original: string, entity: string) => {
      if (!entity.startsWith('#')) return entities[entity.toLowerCase()] ?? original;
      const isHex = entity[1].toLowerCase() === 'x';
      const codePoint = Number.parseInt(entity.slice(isHex ? 2 : 1), isHex ? 16 : 10);
      return codePoint > 0 && codePoint <= 0x10ffff ? String.fromCodePoint(codePoint) : '';
    })
    .replace(/\s+/g, ' ')
    .trim();
}

function toVehicle(row: unknown): Vehicle | null {
  if (!isRecord(row) || typeof row.vehicleId !== 'number' || !Number.isSafeInteger(row.vehicleId) ||
      row.vehicleId <= 0 || typeof row.lat !== 'number' || typeof row.lon !== 'number' ||
      (row.lat === 0 && row.lon === 0)) return null;
  const updatedAt = parseZtmInstant(row.generated);
  if (updatedAt === null) return null;
  const number = cleanText(row.routeShortName);
  const routeId = typeof row.routeId === 'number' ? row.routeId : '';
  try {
    const line = new RouteNumber(number || routeId).value;
    if (line === '—' || !line) return null;
    return {
      id: row.vehicleId,
      code: cleanText(row.vehicleCode) || String(row.vehicleId),
      line,
      destination: cleanText(row.headsign),
      coordinates: new Coordinates(row.lat, row.lon),
      delaySeconds: typeof row.delay === 'number' && Number.isFinite(row.delay) ? row.delay : null,
      updatedAt,
    };
  } catch {
    return null;
  }
}

function toNotice(row: unknown): TransitNotice | null {
  if (!isRecord(row)) return null;
  const title = cleanText(row.title ?? row.tytul);
  if (!title) return null;
  const start = row.publishFrom ?? row.data_rozpoczecia;
  const end = row.publishTo ?? row.data_zakonczenia;
  const startsAt = parseZtmInstant(start);
  const endsAt = parseZtmInstant(end);
  if ((start && startsAt === null) || (end && endsAt === null) ||
      (startsAt !== null && endsAt !== null && endsAt <= startsAt)) return null;
  const id = typeof row.url === 'string' && row.url.trim() ? row.url : JSON.stringify([title, startsAt]);
  const lines = Array.isArray(row.lineNumbers) ? row.lineNumbers.map(cleanText).filter(Boolean) : [];
  return {
    id,
    title,
    description: cleanText(row.content ?? row.tresc) || cleanText(row.summary),
    lines: [...new Set(lines)],
    startsAt,
    endsAt,
  };
}

function requireFeed(value: unknown, key: string, legacyKey?: string) {
  if (!isRecord(value)) throw new Error('Nieprawidłowa odpowiedź TRISTAR.');
  const rows: unknown = value[key] ?? (legacyKey ? value[legacyKey] : undefined);
  if (!Array.isArray(rows)) throw new Error('Brak listy rekordów TRISTAR.');
  return { value, rows: rows as unknown[] };
}

export function parseVehicleFeed(raw: unknown): TransitSnapshot<Vehicle> {
  const { value, rows } = requireFeed(raw, 'vehicles');
  const updatedAt = parseZtmInstant(value.lastUpdate);
  if (updatedAt === null) throw new Error('Brak czasu aktualizacji pojazdów.');
  const items = new Map<number, Vehicle>();
  for (const row of rows) {
    const vehicle = toVehicle(row);
    if (!vehicle) continue;
    if ((items.get(vehicle.id)?.updatedAt ?? -Infinity) <= vehicle.updatedAt) items.set(vehicle.id, vehicle);
  }
  if (rows.length && !items.size) throw new Error('Brak poprawnych pozycji pojazdów.');
  return { updatedAt, items: [...items.values()] };
}

export function parseNoticeFeed(raw: unknown): TransitSnapshot<TransitNotice> {
  const { value, rows } = requireFeed(raw, 'results', 'komunikaty');
  const metadata = isRecord(value.metadata) ? value.metadata : {};
  const updatedAt = parseZtmInstant(metadata.generationDate ?? value.data_wygenerowania);
  if (updatedAt === null) throw new Error('Brak czasu aktualizacji komunikatów.');
  const items = new Map<string, TransitNotice>();
  for (const row of rows) {
    const notice = toNotice(row);
    if (notice) items.set(notice.id, notice);
  }
  if (rows.length && !items.size) throw new Error('Brak poprawnych komunikatów.');
  return { updatedAt, items: [...items.values()] };
}

export class TristarClient implements ITransitSource {
  async fetchVehicles(): Promise<TransitSnapshot<Vehicle>> {
    return parseVehicleFeed(await requestJson(VEHICLES_URL, 'pojazdy'));
  }

  async fetchNotices(): Promise<TransitSnapshot<TransitNotice>> {
    return parseNoticeFeed(await requestJson(NOTICES_URL, 'komunikaty'));
  }
}
