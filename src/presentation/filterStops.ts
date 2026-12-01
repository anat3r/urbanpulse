import type { Stop } from '../domain/entities/Stop';

export type StopTypeFilter = 'ALL' | 'BUS' | 'TRAM' | 'UNKNOWN';
export type StopSort = 'NAME' | 'ID';

const polishNameCollator = new Intl.Collator('pl');

export interface StopFilters {
  query: string;
  type: StopTypeFilter;
  area: string | null;
  sort: StopSort;
}

export function filterStops(stops: readonly Stop[], filters: StopFilters): Stop[] {
  const query = filters.query.trim().toLocaleLowerCase('pl');

  return stops.filter((stop) => {
    if (query && !stop.stopName.toLocaleLowerCase('pl').includes(query) && !String(stop.stopId).includes(query)) {
      return false;
    }
    if (filters.type === 'BUS' && stop.stopType !== 'BUS' && stop.stopType !== 'BUS_TRAM') return false;
    if (filters.type === 'TRAM' && stop.stopType !== 'TRAM' && stop.stopType !== 'BUS_TRAM') return false;
    if (filters.type === 'UNKNOWN' && stop.stopType && stop.stopType !== 'UNKNOWN') return false;
    if (filters.area === '' && stop.zoneName) return false;
    if (filters.area !== null && filters.area !== '' && stop.zoneName !== filters.area) return false;
    return true;
  }).sort((a, b) => filters.sort === 'ID'
    ? a.stopId - b.stopId
    : polishNameCollator.compare(a.stopName, b.stopName) || a.stopId - b.stopId
  );
}

export function getStopAreas(stops: readonly Stop[]): string[] {
  return [...new Set(stops.map((stop) => stop.zoneName).filter((area): area is string => !!area))]
    .sort(polishNameCollator.compare);
}
