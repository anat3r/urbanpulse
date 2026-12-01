import { create } from 'zustand';

import type { Stop } from '../domain/entities/Stop';
import type { PublicUser } from '../domain/entities/User';
import type { IStopRepository } from '../domain/repositories/IStopRepository';

export interface AppStore {
  currentUser: PublicUser | null;
  favorites: Stop[];
  pendingFavoriteIds: number[];
  error: string | null;
  setUser(user: PublicUser | null): void;
  loadFavorites(): Promise<void>;
  addFavorite(stop: Stop): Promise<void>;
  removeFavorite(stopId: number): Promise<void>;
  updateFavoriteNote(stopId: number, note: string): Promise<void>;
}

function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : 'Nie udało się zapisać zmiany.';
}

export function createAppStore(stopRepository: IStopRepository) {
  let writeTail: Promise<void> = Promise.resolve();
  let loadVersion = 0;
  const pendingKeys = new Set<string>();

  function queueWrite(operation: () => Promise<void>): Promise<void> {
    const result = writeTail.then(operation);
    writeTail = result.then(() => undefined, () => undefined);
    return result;
  }

  return create<AppStore>()((set, get) => ({
    currentUser: null,
    favorites: [],
    pendingFavoriteIds: [],
    error: null,

    setUser(user) {
      loadVersion++;
      set({ currentUser: user, favorites: [], pendingFavoriteIds: [], error: null });
    },

    async loadFavorites() {
      const user = get().currentUser;
      const version = ++loadVersion;
      if (!user) {
        set({ favorites: [] });
        return;
      }
      try {
        await writeTail;
        await stopRepository.initDatabase();
        const favorites = await stopRepository.getFavorites(user.id);
        if (get().currentUser?.id === user.id && loadVersion === version) {
          set({ favorites, error: null });
        }
      } catch (error) {
        if (get().currentUser?.id === user.id && loadVersion === version) {
          set({ error: errorMessage(error) });
        }
        throw error;
      }
    },

    async addFavorite(stop) {
      const user = get().currentUser;
      if (!user) throw new Error('Zaloguj się, aby zapisać przystanek.');
      const key = `${user.id}:${stop.stopId}`;
      if (pendingKeys.has(key)) throw new Error('Zmiana tego przystanku jest już zapisywana.');
      if (get().favorites.some((favorite) => favorite.stopId === stop.stopId)) return;

      pendingKeys.add(key);
      set((state) => ({
        favorites: [...state.favorites, stop],
        pendingFavoriteIds: [...state.pendingFavoriteIds, stop.stopId],
        error: null,
      }));

      try {
        await queueWrite(async () => {
          await stopRepository.initDatabase();
          await stopRepository.saveFavorite(user.id, stop);
        });
      } catch (error) {
        if (get().currentUser?.id === user.id) {
          set((state) => ({
            favorites: state.favorites.filter((favorite) => favorite.stopId !== stop.stopId),
            error: errorMessage(error),
          }));
        }
        throw error;
      } finally {
        pendingKeys.delete(key);
        if (get().currentUser?.id === user.id) {
          set((state) => ({
            pendingFavoriteIds: state.pendingFavoriteIds.filter((id) => id !== stop.stopId),
          }));
        }
      }
    },

    async removeFavorite(stopId) {
      const user = get().currentUser;
      if (!user) throw new Error('Zaloguj się, aby usunąć przystanek.');
      const key = `${user.id}:${stopId}`;
      if (pendingKeys.has(key)) throw new Error('Zmiana tego przystanku jest już zapisywana.');
      const previousIndex = get().favorites.findIndex((stop) => stop.stopId === stopId);
      if (previousIndex < 0) return;
      const previousStop = get().favorites[previousIndex];

      pendingKeys.add(key);
      set((state) => ({
        favorites: state.favorites.filter((stop) => stop.stopId !== stopId),
        pendingFavoriteIds: [...state.pendingFavoriteIds, stopId],
        error: null,
      }));

      try {
        await queueWrite(async () => {
          await stopRepository.initDatabase();
          await stopRepository.removeFavorite(user.id, stopId);
        });
      } catch (error) {
        if (get().currentUser?.id === user.id) {
          set((state) => {
            const favorites = [...state.favorites];
            favorites.splice(Math.min(previousIndex, favorites.length), 0, previousStop);
            return { favorites, error: errorMessage(error) };
          });
        }
        throw error;
      } finally {
        pendingKeys.delete(key);
        if (get().currentUser?.id === user.id) {
          set((state) => ({
            pendingFavoriteIds: state.pendingFavoriteIds.filter((id) => id !== stopId),
          }));
        }
      }
    },

    async updateFavoriteNote(stopId, note) {
      const user = get().currentUser;
      if (!user) throw new Error('Zaloguj się, aby zmienić notatkę.');
      const key = `${user.id}:${stopId}`;
      if (pendingKeys.has(key)) throw new Error('Zmiana tego przystanku jest już zapisywana.');
      const previousStop = get().favorites.find((stop) => stop.stopId === stopId);
      if (!previousStop) throw new Error('Przystanek nie jest zapisany w ulubionych.');

      pendingKeys.add(key);
      set((state) => ({
        favorites: state.favorites.map((stop) =>
          stop.stopId === stopId ? stop.withNotes(note) : stop
        ),
        pendingFavoriteIds: [...state.pendingFavoriteIds, stopId],
        error: null,
      }));

      try {
        await queueWrite(async () => {
          await stopRepository.initDatabase();
          await stopRepository.updateFavoriteNote(user.id, stopId, note);
        });
      } catch (error) {
        if (get().currentUser?.id === user.id) {
          set((state) => ({
            favorites: state.favorites.map((stop) =>
              stop.stopId === stopId ? previousStop : stop
            ),
            error: errorMessage(error),
          }));
        }
        throw error;
      } finally {
        pendingKeys.delete(key);
        if (get().currentUser?.id === user.id) {
          set((state) => ({
            pendingFavoriteIds: state.pendingFavoriteIds.filter((id) => id !== stopId),
          }));
        }
      }
    },
  }));
}
