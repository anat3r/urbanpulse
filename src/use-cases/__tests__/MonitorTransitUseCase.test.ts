import { MonitorTransitUseCase } from '../MonitorTransitUseCase';

describe('offline transit snapshots', () => {
  const snapshot = { updatedAt: Date.parse('2026-12-01T10:00:00Z'), items: [] };
  const makeServices = () => {
    const source = { fetchVehicles: jest.fn(), fetchNotices: jest.fn() };
    const cache = {
      saveVehicles: jest.fn(), vehiclesIn: jest.fn(), findVehicle: jest.fn(),
      saveNotices: jest.fn(), readNotices: jest.fn(), saveDepartures: jest.fn(), readDepartures: jest.fn(),
    };
    const departures = { execute: jest.fn() };
    return { source, cache, departures, monitor: new MonitorTransitUseCase(source, cache, departures) };
  };

  it('keeps saved notices on failure and permits a retry', async () => {
    const { source, cache, monitor } = makeServices();
    cache.readNotices.mockResolvedValue(snapshot);
    source.fetchNotices.mockRejectedValueOnce(new Error('offline')).mockResolvedValueOnce(snapshot);
    await expect(monitor.refreshNotices()).rejects.toThrow('offline');
    expect(cache.saveNotices).not.toHaveBeenCalled();
    await expect(monitor.readNotices()).resolves.toEqual(snapshot);
    await expect(monitor.refreshNotices()).resolves.toEqual(snapshot);
    expect(cache.saveNotices).toHaveBeenCalledWith(snapshot);
  });

  it('shares one vehicle refresh between simultaneous callers', async () => {
    const { source, cache, monitor } = makeServices();
    source.fetchVehicles.mockResolvedValue(snapshot);
    const first = monitor.refreshVehicles();
    expect(monitor.refreshVehicles()).toBe(first);
    await expect(first).resolves.toBe(snapshot.updatedAt);
    expect(source.fetchVehicles).toHaveBeenCalledTimes(1);
    expect(cache.saveVehicles).toHaveBeenCalledTimes(1);
  });

  it('stamps keyed departure snapshots and preserves them on failure', async () => {
    jest.useFakeTimers().setSystemTime(snapshot.updatedAt);
    try {
      const { cache, departures, monitor } = makeServices();
      departures.execute.mockResolvedValueOnce([]).mockRejectedValueOnce(new Error('offline'));
      const first = monitor.refreshDepartures(25);
      expect(monitor.refreshDepartures(25)).toBe(first);
      await expect(first).resolves.toEqual(snapshot);
      await expect(monitor.refreshDepartures(25)).rejects.toThrow('offline');
      expect(cache.saveDepartures).toHaveBeenCalledTimes(1);
      expect(cache.saveDepartures).toHaveBeenCalledWith(25, snapshot);
    } finally {
      jest.useRealTimers();
    }
  });
});
