export const INCIDENT_TYPES = ['BREAKDOWN', 'DELAY', 'CROWDING'] as const;
export type IncidentType = typeof INCIDENT_TYPES[number];
export type IncidentTargetKind = 'stop' | 'vehicle';

export interface IncidentTarget {
  readonly kind: IncidentTargetKind;
  readonly id: number;
}

export interface Incident {
  readonly id: string;
  readonly authorId: string;
  readonly target: IncidentTarget;
  readonly targetLabel: string;
  readonly type: IncidentType;
  readonly description: string;
  readonly createdAt: number;
}
