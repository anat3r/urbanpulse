import type { Stop } from '../domain/entities/Stop';
import type { IStopRepository } from '../domain/repositories/IStopRepository';
import type { IZtmApiRepository } from '../domain/repositories/IZtmApiRepository';

export class SyncStopsUseCase {
  private lastRefreshAttempt: number | undefined;
  private lastRefreshSuccess: number | undefined;
  private refresh: Promise<Stop[]> | undefined;

  public async refreshIfNeeded(): Promise<Stop[] | null> {
    if (this.refresh) return this.refresh;
    const now = Date.now();
    const recentlyUpdated = this.lastRefreshSuccess !== undefined && now - this.lastRefreshSuccess < 86_400_000;
    const recentlyAttempted = this.lastRefreshAttempt !== undefined && now - this.lastRefreshAttempt < 60_000;
    if (recentlyUpdated || recentlyAttempted) return null;
    this.lastRefreshAttempt = now;
    this.refresh = this.execute(true).then((stops) => {
      this.lastRefreshSuccess = Date.now();
      return stops;
    }).finally(() => { this.refresh = undefined; });
    return this.refresh;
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
