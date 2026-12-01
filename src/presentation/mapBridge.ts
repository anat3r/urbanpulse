import { GeoBoundingBox } from '../domain/value-objects/GeoBoundingBox';

type StopAction = 'ADD_FAVORITE' | 'REMOVE_FAVORITE' | 'OPEN_DEPARTURES' | 'REPORT_STOP';

type MapMessage =
  | { kind: 'viewport'; box: GeoBoundingBox }
  | { kind: 'stop'; action: StopAction; id: number }
  | { kind: 'vehicle'; id: number }
  | { kind: 'tiles'; available: boolean }
  | { kind: 'error' };

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isStopAction(value: unknown): value is StopAction {
  return value === 'ADD_FAVORITE' || value === 'REMOVE_FAVORITE' ||
    value === 'OPEN_DEPARTURES' || value === 'REPORT_STOP';
}

function isId(value: unknown): value is number {
  return typeof value === 'number' && Number.isSafeInteger(value) && value > 0;
}

export function parseMapMessage(data: string): MapMessage | null {
  let payload: unknown;
  try { payload = JSON.parse(data); } catch { return null; }
  if (!isRecord(payload)) return null;
  const { type, minLat, maxLat, minLon, maxLon, zoom, stopId, vehicleId } = payload;
  if (type === 'MAP_ERROR') return { kind: 'error' };
  if (type === 'TILES_OK' || type === 'TILES_ERROR') return { kind: 'tiles', available: type === 'TILES_OK' };
  if (type === 'REPORT_VEHICLE' && isId(vehicleId)) return { kind: 'vehicle', id: vehicleId };
  if (isStopAction(type) && isId(stopId)) return { kind: 'stop', action: type, id: stopId };
  if (type !== 'VIEWPORT' || typeof minLat !== 'number' || typeof maxLat !== 'number' ||
      typeof minLon !== 'number' || typeof maxLon !== 'number' || typeof zoom !== 'number') return null;
  try {
    return { kind: 'viewport', box: new GeoBoundingBox(minLat, maxLat, minLon, maxLon, zoom) };
  } catch {
    return null;
  }
}
