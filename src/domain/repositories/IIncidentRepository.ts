import type { Incident } from '../entities/Incident';

export interface IIncidentRepository {
  save(incident: Incident): Promise<void>;
  listForUser(authorId: string): Promise<readonly Incident[]>;
}
