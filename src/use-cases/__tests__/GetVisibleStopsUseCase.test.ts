import { Stop } from '../../domain/entities/Stop';
import type { IStopRepository } from '../../domain/repositories/IStopRepository';
import { Coordinates } from '../../domain/value-objects/Coordinates';
import { GeoBoundingBox } from '../../domain/value-objects/GeoBoundingBox';
import { GetVisibleStopsUseCase } from '../GetVisibleStopsUseCase';

describe('GetVisibleStopsUseCase', () => {
  const stop = new Stop(1, 'Dworzec', new Coordinates(54.35, 18.64));
  let repository: jest.Mocked<Pick<IStopRepository, 'initDatabase' | 'getStopsInBoundingBox'>>;
  let useCase: GetVisibleStopsUseCase;

  beforeEach(() => {
    repository = { initDatabase: jest.fn(), getStopsInBoundingBox: jest.fn().mockResolvedValue([stop]) };
    useCase = new GetVisibleStopsUseCase(repository as unknown as IStopRepository);
  });

  it('does not touch the database when the map is zoomed out', async () => {
    await expect(useCase.execute(new GeoBoundingBox(54, 55, 18, 19, 14))).resolves.toEqual([]);
    expect(repository.getStopsInBoundingBox).not.toHaveBeenCalled();
  });

  it('reads stops inside the visible rectangle from zoom 15', async () => {
    const box = new GeoBoundingBox(54, 55, 18, 19, 15);
    await expect(useCase.execute(box)).resolves.toEqual([stop]);
    expect(repository.getStopsInBoundingBox).toHaveBeenCalledWith(box);
  });
});
