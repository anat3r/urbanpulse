import { Stop } from '../../domain/entities/Stop';
import type { IStopRepository } from '../../domain/repositories/IStopRepository';
import type { IZtmApiRepository } from '../../domain/repositories/IZtmApiRepository';
import { Coordinates } from '../../domain/value-objects/Coordinates';
import { SyncStopsUseCase } from '../SyncStopsUseCase';

describe('SyncStopsUseCase', () => {
  const cached = new Stop(1, 'Zapisany', new Coordinates(54.35, 18.64));
  const remote = new Stop(2, 'Pobrany', new Coordinates(54.36, 18.65));
  let stops: jest.Mocked<Pick<IStopRepository, 'initDatabase' | 'getAllStops' | 'saveStops'>>;
  let api: jest.Mocked<IZtmApiRepository>;
  let useCase: SyncStopsUseCase;

  beforeEach(() => {
    jest.useFakeTimers().setSystemTime(new Date('2026-10-15T12:00:00Z'));
    stops = { initDatabase: jest.fn(), getAllStops: jest.fn().mockResolvedValue([cached]), saveStops: jest.fn() };
    api = { fetchStopsFromApi: jest.fn().mockResolvedValue([remote]), fetchDepartures: jest.fn() };
    useCase = new SyncStopsUseCase(stops as unknown as IStopRepository, api);
  });

  afterEach(() => jest.useRealTimers());

  it('serves the local cache without a network request', async () => {
    await expect(useCase.execute()).resolves.toEqual([cached]);
    expect(api.fetchStopsFromApi).not.toHaveBeenCalled();
  });

  it('downloads and saves stops when the cache is empty', async () => {
    stops.getAllStops.mockResolvedValue([]);
    await expect(useCase.execute()).resolves.toEqual([remote]);
    expect(stops.saveStops).toHaveBeenCalledWith([remote]);
  });

  it('does not overwrite the cache with an empty server answer', async () => {
    api.fetchStopsFromApi.mockResolvedValue([]);
    await expect(useCase.execute(true)).rejects.toThrow('pustą listę');
    expect(stops.saveStops).not.toHaveBeenCalled();
  });

  it('refreshes again only after 24 hours', async () => {
    await useCase.refreshIfNeeded();
    jest.advanceTimersByTime(86_400_000 - 1);
    await expect(useCase.refreshIfNeeded()).resolves.toBeNull();
    jest.advanceTimersByTime(1);
    await expect(useCase.refreshIfNeeded()).resolves.toEqual([remote]);
    expect(api.fetchStopsFromApi).toHaveBeenCalledTimes(2);
  });

  it('retries a failed refresh after one minute', async () => {
    api.fetchStopsFromApi.mockRejectedValueOnce(new Error('offline'));
    await expect(useCase.refreshIfNeeded()).rejects.toThrow('offline');
    await expect(useCase.refreshIfNeeded()).resolves.toBeNull();
    jest.advanceTimersByTime(60_000);
    await expect(useCase.refreshIfNeeded()).resolves.toEqual([remote]);
  });
});
