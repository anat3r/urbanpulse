import type { Stop } from '../domain/entities/Stop';
import type { IStopRepository } from '../domain/repositories/IStopRepository';
import type { IZtmApiRepository } from '../domain/repositories/IZtmApiRepository';

export class SyncStopsUseCase {
  constructor(
    private readonly stopRepo: IStopRepository,
    private readonly apiRepo: IZtmApiRepository
  ) {}

  public async execute(forceRefresh = false): Promise<Stop[]> {
    await this.stopRepo.initDatabase();

    if (!forceRefresh) {
      const cachedStops = await this.stopRepo.getAllStops();
      if (cachedStops.length > 0) return cachedStops;
    }

    const remoteStops = await this.apiRepo.fetchStopsFromApi();
    await this.stopRepo.saveStops(remoteStops);
    return remoteStops;
  }
}
