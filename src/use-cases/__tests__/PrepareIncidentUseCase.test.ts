import { Coordinates } from '../../domain/value-objects/Coordinates';
import { isActiveNotice } from '../../domain/entities/TransitNotice';
import { PrepareIncidentUseCase } from '../PrepareIncidentUseCase';

describe('incident geofencing and freshness', () => {
  const centre = new Coordinates(0, 0);
  const position = (metres: number) => new Coordinates(0, metres / 6371000 * 180 / Math.PI);
  const gps = { requestPermissions: jest.fn(), getCurrentPosition: jest.fn() };
  const vehicles = { findVehicle: jest.fn() };
  const stops = { getAllStops: jest.fn() };
  const ids = { createId: jest.fn(() => 'report-id') };
  const useCase = new PrepareIncidentUseCase(stops, vehicles, gps, ids);
  const input = {
    authorId: 'account', target: { kind: 'stop', id: 21 } as const,
    type: 'CROWDING' as const, description: '  Duży tłok  ',
  };

  beforeEach(() => {
    jest.useFakeTimers().setSystemTime(new Date('2026-12-01T10:00:00Z'));
    jest.clearAllMocks();
    stops.getAllStops.mockResolvedValue([{ stopId: 21, stopName: 'Przystanek', coordinates: centre }]);
  });

  afterEach(() => jest.useRealTimers());

  it('accepts the boundary and trims the description', async () => {
    gps.getCurrentPosition.mockResolvedValue(position(150));
    await expect(useCase.execute(input)).resolves.toMatchObject({
      authorId: 'account', targetLabel: 'Przystanek', description: 'Duży tłok', createdAt: Date.now(),
    });
  });

  it('rejects a distance that would round down to 150 m', async () => {
    gps.getCurrentPosition.mockResolvedValue(position(150.1));
    await expect(useCase.execute(input)).rejects.toThrow('150 m');
    expect(ids.createId).not.toHaveBeenCalled();
  });

  it('checks a vehicle from the repository and rejects an expired measurement', async () => {
    gps.getCurrentPosition.mockResolvedValue(centre);
    vehicles.findVehicle.mockResolvedValue({
      id: 55, code: '5867', line: '8', coordinates: centre, updatedAt: Date.now() - 120_000,
    });
    const vehicleReport = { ...input, target: { kind: 'vehicle', id: 55 } as const };
    await expect(useCase.execute(vehicleReport)).resolves.toMatchObject({ targetLabel: 'Linia 8 · 5867' });
    jest.advanceTimersByTime(1);
    await expect(useCase.execute(vehicleReport)).rejects.toThrow('aktualnej pozycji');
    expect(vehicles.findVehicle).toHaveBeenCalledWith(55);
  });

  it('rejects unavailable or low accuracy location', async () => {
    gps.getCurrentPosition.mockResolvedValueOnce(null).mockResolvedValueOnce(new Coordinates(0, 0, 151));
    await expect(useCase.execute(input)).rejects.toThrow('Zezwól');
    await expect(useCase.execute(input)).rejects.toThrow('niedokładna');
    expect(stops.getAllStops).not.toHaveBeenCalled();
  });

  it('validates account and description before reading GPS', async () => {
    await expect(useCase.execute({ ...input, authorId: '' })).rejects.toThrow('Zaloguj');
    await expect(useCase.execute({ ...input, description: ' ' })).rejects.toThrow('opis');
    expect(gps.getCurrentPosition).not.toHaveBeenCalled();
  });

  it('uses an inclusive notice start and exclusive expiry', () => {
    const now = Date.now();
    const notice = { id: 'notice', title: 'Objazd', description: '', lines: [], startsAt: now, endsAt: now + 60_000 };
    expect(isActiveNotice(notice, now - 1)).toBe(false);
    expect(isActiveNotice(notice, now)).toBe(true);
    jest.advanceTimersByTime(60_000);
    expect(isActiveNotice(notice, Date.now())).toBe(false);
  });
});
