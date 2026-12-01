import type { Departure } from '../entities/Departure';
import type { TransitNotice } from '../entities/TransitNotice';
import type { Vehicle } from '../entities/Vehicle';
import type { GeoBoundingBox } from '../value-objects/GeoBoundingBox';

export interface TransitSnapshot<T> {
  readonly updatedAt: number;
  readonly items: readonly T[];
}

export interface ITransitSource {
  fetchVehicles(): Promise<TransitSnapshot<Vehicle>>;
  fetchNotices(): Promise<TransitSnapshot<TransitNotice>>;
}

export interface ITransitCache {
  saveVehicles(snapshot: TransitSnapshot<Vehicle>): Promise<void>;
  vehiclesIn(box: GeoBoundingBox): Promise<TransitSnapshot<Vehicle> | null>;
  findVehicle(id: number): Promise<Vehicle | null>;
  saveNotices(snapshot: TransitSnapshot<TransitNotice>): Promise<void>;
  readNotices(): Promise<TransitSnapshot<TransitNotice> | null>;
  saveDepartures(stopId: number, snapshot: TransitSnapshot<Departure>): Promise<void>;
  readDepartures(stopId: number): Promise<TransitSnapshot<Departure> | null>;
}
