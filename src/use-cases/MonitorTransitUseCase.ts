import type { Departure } from '../domain/entities/Departure';
import type { TransitNotice } from '../domain/entities/TransitNotice';
import type { Vehicle } from '../domain/entities/Vehicle';
import type { ITransitCache, ITransitSource, TransitSnapshot } from '../domain/repositories/ITransitData';
import type { GeoBoundingBox } from '../domain/value-objects/GeoBoundingBox';
import type { GetLiveDeparturesUseCase } from './GetLiveDeparturesUseCase';

export class MonitorTransitUseCase {
  private vehiclesRefresh?: Promise<number>;
  private noticesRefresh?: Promise<TransitSnapshot<TransitNotice>>;
  private readonly departureRefreshes = new Map<number, Promise<TransitSnapshot<Departure>>>();

  constructor(
    private readonly source: ITransitSource,
    private readonly cache: ITransitCache,
    private readonly liveDepartures: Pick<GetLiveDeparturesUseCase, 'execute'>
  ) {}

  vehiclesIn(box: GeoBoundingBox): Promise<TransitSnapshot<Vehicle> | null> {
    return this.cache.vehiclesIn(box);
  }

  refreshVehicles(): Promise<number> {
    this.vehiclesRefresh ??= this.source.fetchVehicles().then(async (snapshot) => {
      await this.cache.saveVehicles(snapshot);
      return snapshot.updatedAt;
    }).finally(() => { this.vehiclesRefresh = undefined; });
    return this.vehiclesRefresh;
  }

  readNotices(): Promise<TransitSnapshot<TransitNotice> | null> {
    return this.cache.readNotices();
  }

  refreshNotices(): Promise<TransitSnapshot<TransitNotice>> {
    this.noticesRefresh ??= this.source.fetchNotices().then(async (snapshot) => {
      await this.cache.saveNotices(snapshot);
      return snapshot;
    }).finally(() => { this.noticesRefresh = undefined; });
    return this.noticesRefresh;
  }

  readDepartures(stopId: number): Promise<TransitSnapshot<Departure> | null> {
    return this.cache.readDepartures(stopId);
  }

  refreshDepartures(stopId: number): Promise<TransitSnapshot<Departure>> {
    const inFlight = this.departureRefreshes.get(stopId);
    if (inFlight) return inFlight;
    const request = this.liveDepartures.execute(stopId).then(async (items) => {
      const snapshot = { updatedAt: Date.now(), items };
      await this.cache.saveDepartures(stopId, snapshot);
      return snapshot;
    }).finally(() => { this.departureRefreshes.delete(stopId); });
    this.departureRefreshes.set(stopId, request);
    return request;
  }
}
