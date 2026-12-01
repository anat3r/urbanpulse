import { DepartureDelay } from '../value-objects/DepartureDelay';
import { RouteNumber } from '../value-objects/RouteNumber';

export class Departure {
  public readonly routeNumber: RouteNumber;
  public readonly delay: DepartureDelay;

  constructor(
    public readonly id: string,
    rawRouteNumber: number | string,
    public readonly headsign: string,
    public readonly theoreticalTime: string,
    public readonly estimatedTime?: string,
    rawDelayInSeconds?: number | null
  ) {
    if (!id.trim()) throw new Error('Identyfikator odjazdu nie może być pusty.');
    if (!theoreticalTime.trim()) throw new Error('Czas rozkładowy nie może być pusty.');

    this.routeNumber = new RouteNumber(rawRouteNumber);
    this.delay = new DepartureDelay(rawDelayInSeconds);
  }
}
