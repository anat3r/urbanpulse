import { Coordinates } from '../value-objects/Coordinates';

export class Stop {
  public readonly stopName: string;

  constructor(
    public readonly stopId: number,
    stopName: string,
    public readonly coordinates: Coordinates,
    public readonly stopDesc?: string,
    public readonly notes?: string,
    public readonly stopType?: string,
    public readonly zoneName?: string
  ) {
    if (!Number.isSafeInteger(stopId) || stopId <= 0) {
      throw new Error(`Nieprawidłowy identyfikator przystanku: ${stopId}`);
    }
    if (typeof stopName !== 'string' || !stopName.trim()) {
      throw new Error('Nazwa przystanku nie może być pusta.');
    }
    this.stopName = stopName.trim();
  }

  public distanceToInMeters(target: Coordinates): number {
    return this.coordinates.distanceToInMeters(target);
  }

  public withNotes(notes: string): Stop {
    return new Stop(this.stopId, this.stopName, this.coordinates, this.stopDesc, notes, this.stopType, this.zoneName);
  }
}
