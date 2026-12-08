import type { IZtmApiRepository } from '../../domain/repositories/IZtmApiRepository';
import { Departure } from '../../domain/entities/Departure';
import { GetLiveDeparturesUseCase } from '../GetLiveDeparturesUseCase';

describe('GetLiveDeparturesUseCase', () => {
  let repository: jest.Mocked<IZtmApiRepository>;
  let useCase: GetLiveDeparturesUseCase;

  beforeEach(() => {
    jest.useFakeTimers();
    jest.setSystemTime(new Date('2026-10-15T12:00:00Z'));
    repository = { fetchStopsFromApi: jest.fn(), fetchDepartures: jest.fn() };
    useCase = new GetLiveDeparturesUseCase(repository);
  });

  afterEach(() => jest.useRealTimers());

  it('drops departures older than two minutes and keeps the boundary', async () => {
    repository.fetchDepartures.mockResolvedValue([
      new Departure('old', 2, 'Jelitkowo', '2026-10-15T11:57:59Z'),
      new Departure('boundary', 6, 'Łostowice', '2026-10-15T11:58:00Z'),
      new Departure('future', 10177, 'Migowo', '2026-10-15T12:05:00Z'),
    ]);
    const result = await useCase.execute(2072);
    expect(repository.fetchDepartures).toHaveBeenCalledWith(2072);
    expect(result.map((departure) => departure.id)).toEqual(['boundary', 'future']);
    expect(result[1].routeNumber.value).toBe('177');
  });

  it('prefers estimated time when the vehicle is delayed', async () => {
    repository.fetchDepartures.mockResolvedValue([
      new Departure('late', 8, 'Stogi', '2026-10-15T11:55:00Z', '2026-10-15T12:03:00Z', 480),
    ]);
    expect(await useCase.execute(2072)).toHaveLength(1);
  });

  // Times without a date are local, so "now" is also built from local parts to work in any time zone.
  it('reads a bare HH:mm just after midnight as belonging to the previous day', async () => {
    jest.setSystemTime(new Date(2026, 9, 15, 0, 5));
    repository.fetchDepartures.mockResolvedValue([
      new Departure('yesterday', 2, 'Jelitkowo', '23:59'),
      new Departure('boundary', 6, 'Łostowice', '00:03'),
      new Departure('future', 8, 'Stogi', '00:30'),
    ]);
    const result = await useCase.execute(2072);
    expect(result.map((departure) => departure.id)).toEqual(['boundary', 'future']);
  });

  it('reads a bare HH:mm just before midnight as belonging to the next day', async () => {
    jest.setSystemTime(new Date(2026, 9, 15, 23, 59));
    repository.fetchDepartures.mockResolvedValue([new Departure('tomorrow', 2, 'Jelitkowo', '00:05')]);
    expect(await useCase.execute(2072)).toHaveLength(1);
  });

  it('keeps a departure whose time cannot be parsed', async () => {
    repository.fetchDepartures.mockResolvedValue([new Departure('unknown', 2, 'Jelitkowo', 'brak danych')]);
    expect(await useCase.execute(2072)).toHaveLength(1);
  });
});
