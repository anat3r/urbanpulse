import { create } from 'zustand';

import type { Incident } from '../domain/entities/Incident';
import type { IIncidentRepository } from '../domain/repositories/IIncidentRepository';

interface IncidentState {
  readonly byUser: Readonly<Record<string, readonly Incident[]>>;
  readonly pendingIds: readonly string[];
  load(authorId: string): Promise<void>;
  add(incident: Incident): Promise<void>;
}

export function createIncidentStore(repository: IIncidentRepository) {
  return create<IncidentState>((set, get) => ({
    byUser: {},
    pendingIds: [],
    async load(authorId) {
      const stored = await repository.listForUser(authorId);
      set((state) => {
        const entries = new Map(stored.map((incident) => [incident.id, incident]));
        for (const incident of state.byUser[authorId] ?? []) entries.set(incident.id, incident);
        const ordered = [...entries.values()].sort((first, second) => second.createdAt - first.createdAt);
        return { byUser: { ...state.byUser, [authorId]: ordered } };
      });
    },
    async add(incident) {
      const { authorId, id } = incident;
      if (get().byUser[authorId]?.some((item) => item.id === id)) return;
      set((state) => ({
        byUser: { ...state.byUser, [authorId]: [incident, ...(state.byUser[authorId] ?? [])] },
        pendingIds: [...state.pendingIds, id],
      }));
      try {
        await repository.save(incident);
      } catch (error) {
        set((state) => ({
          byUser: { ...state.byUser, [authorId]: (state.byUser[authorId] ?? []).filter((item) => item.id !== id) },
        }));
        throw error;
      } finally {
        set((state) => ({ pendingIds: state.pendingIds.filter((pendingId) => pendingId !== id) }));
      }
    },
  }));
}
