import type { Stop } from '../domain/entities/Stop';
import type { IStopRepository } from '../domain/repositories/IStopRepository';
import type { IZtmApiRepository } from '../domain/repositories/IZtmApiRepository';

export class SyncStopsUseCase {
  private lastRefreshAttempt: number | undefined;

  public async refreshIfNeeded(): Promise<Stop[] | null> {
    const now = Date.now();
    if (this.lastRefreshAttempt !== undefined && now - this.lastRefreshAttempt < 86_400_000) return null;
    this.lastRefreshAttempt = now;
    return this.execute(true);
  }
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
    if (!remoteStops.length) throw new Error('ZTM zwrócił pustą listę przystanków.');
    await this.stopRepo.saveStops(remoteStops);
    return remoteStops;
  }
}
