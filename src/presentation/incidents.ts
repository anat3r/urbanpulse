import type { IncidentType } from '../domain/entities/Incident';

export const INCIDENT_LABELS: Record<IncidentType, string> = {
  BREAKDOWN: 'Awaria',
  DELAY: 'Opóźnienie',
  CROWDING: 'Tłok',
};

export function formatSnapshotTime(timestamp: number): string {
  return new Date(timestamp).toLocaleString('pl-PL', {
    day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit', timeZone: 'Europe/Warsaw',
  });
}
