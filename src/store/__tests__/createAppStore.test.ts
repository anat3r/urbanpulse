import { Stop } from '../../domain/entities/Stop';
import type { IStopRepository } from '../../domain/repositories/IStopRepository';
import { Coordinates } from '../../domain/value-objects/Coordinates';
import { createAppStore } from '../createAppStore';

const user = { id: 'user-1', username: 'anna' };
const first = new Stop(1, 'Brama', new Coordinates(54.35, 18.64));
const second = new Stop(2, 'Dworzec', new Coordinates(54.36, 18.65));
const third = new Stop(3, 'Opera', new Coordinates(54.37, 18.62));

// A write that stays unfinished until the test decides how it ends.
function deferred() {
  let resolve: () => void = () => undefined;
  let reject: (error: Error) => void = () => undefined;
  const promise = new Promise<void>((res, rej) => { resolve = res; reject = rej; });
  return { promise, resolve, reject };
}

// Lets the queued write start before the test continues.
const flush = () => new Promise<void>((resolve) => setTimeout(resolve, 0));

function createRepository(): jest.Mocked<IStopRepository> {
  return {
    initDatabase: jest.fn().mockResolvedValue(undefined),
    getAllStops: jest.fn().mockResolvedValue([]),
    saveStops: jest.fn().mockResolvedValue(undefined),
    getStopsInBoundingBox: jest.fn().mockResolvedValue([]),
    getFavorites: jest.fn().mockResolvedValue([]),
    saveFavorite: jest.fn().mockResolvedValue(undefined),
    removeFavorite: jest.fn().mockResolvedValue(undefined),
    updateFavoriteNote: jest.fn().mockResolvedValue(undefined),
  };
}

describe('createAppStore: optimistic favorites', () => {
  let repository: jest.Mocked<IStopRepository>;
  let store: ReturnType<typeof createAppStore>;

  beforeEach(() => {
    repository = createRepository();
    store = createAppStore(repository);
    store.getState().setUser(user);
  });

  it('shows a new favorite before the write finishes', async () => {
    const write = deferred();
    repository.saveFavorite.mockReturnValueOnce(write.promise);

    const adding = store.getState().addFavorite(first);
    expect(store.getState().favorites).toEqual([first]);
    expect(store.getState().pendingFavoriteIds).toEqual([1]);

    await flush();
    write.resolve();
    await adding;
    expect(store.getState().favorites).toEqual([first]);
    expect(store.getState().pendingFavoriteIds).toEqual([]);
  });

  it('removes the new favorite again when saving fails', async () => {
    repository.saveFavorite.mockRejectedValueOnce(new Error('SQLite'));

    await expect(store.getState().addFavorite(first)).rejects.toThrow('SQLite');

    expect(store.getState().favorites).toEqual([]);
    expect(store.getState().pendingFavoriteIds).toEqual([]);
    expect(store.getState().error).toBe('SQLite');
  });

  it('puts a favorite back in its old place when removing fails', async () => {
    for (const stop of [first, second, third]) await store.getState().addFavorite(stop);
    repository.removeFavorite.mockRejectedValueOnce(new Error('SQLite'));

    await expect(store.getState().removeFavorite(2)).rejects.toThrow('SQLite');

    expect(store.getState().favorites.map((stop) => stop.stopId)).toEqual([1, 2, 3]);
  });

  it('restores the old note when saving the new one fails', async () => {
    await store.getState().addFavorite(first.withNotes('stara'));
    repository.updateFavoriteNote.mockRejectedValueOnce(new Error('SQLite'));

    await expect(store.getState().updateFavoriteNote(1, 'nowa')).rejects.toThrow('SQLite');

    expect(store.getState().favorites[0].notes).toBe('stara');
  });

  it('refuses a second change of a stop that is still being saved', async () => {
    const write = deferred();
    repository.saveFavorite.mockReturnValueOnce(write.promise);
    const adding = store.getState().addFavorite(first);

    await expect(store.getState().removeFavorite(1)).rejects.toThrow('jest już zapisywana');

    await flush();
    write.resolve();
    await adding;
    expect(repository.removeFavorite).not.toHaveBeenCalled();
  });

  it('writes to the database one change at a time', async () => {
    const write = deferred();
    repository.saveFavorite.mockReturnValueOnce(write.promise);
    const addingFirst = store.getState().addFavorite(first);
    const addingSecond = store.getState().addFavorite(second);

    await flush();
    expect(repository.saveFavorite).toHaveBeenCalledTimes(1);

    write.resolve();
    await Promise.all([addingFirst, addingSecond]);
    expect(repository.saveFavorite).toHaveBeenCalledTimes(2);
  });

  it('does not touch the next user when a write of the previous one fails', async () => {
    const write = deferred();
    repository.saveFavorite.mockReturnValueOnce(write.promise);
    const adding = store.getState().addFavorite(first);
    const failure = expect(adding).rejects.toThrow('SQLite');
    await flush();

    store.getState().setUser({ id: 'user-2', username: 'jan' });
    write.reject(new Error('SQLite'));
    await failure;

    expect(store.getState().favorites).toEqual([]);
    expect(store.getState().error).toBeNull();
  });

  it('requires a signed-in user', async () => {
    store.getState().setUser(null);

    await expect(store.getState().addFavorite(first)).rejects.toThrow('Zaloguj się');

    expect(repository.saveFavorite).not.toHaveBeenCalled();
  });
});
