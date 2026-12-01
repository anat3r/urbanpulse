import { INCIDENT_TYPES, type Incident, type IncidentTarget, type IncidentType } from '../domain/entities/Incident';
import { isFreshVehicle } from '../domain/entities/Vehicle';
import type { ILocationService } from '../domain/repositories/ILocationService';
import type { IStopRepository } from '../domain/repositories/IStopRepository';
import type { ITransitCache } from '../domain/repositories/ITransitData';
import type { IUserIdGenerator } from '../domain/repositories/IUserIdGenerator';

export const INCIDENT_RADIUS_METRES = 150;
export const INCIDENT_DESCRIPTION_LIMIT = 500;

export class PrepareIncidentUseCase {
  constructor(
    private readonly stops: Pick<IStopRepository, 'getAllStops'>,
    private readonly vehicles: Pick<ITransitCache, 'findVehicle'>,
    private readonly location: ILocationService,
    private readonly ids: IUserIdGenerator
  ) {}

  async execute(input: {
    authorId: string;
    target: IncidentTarget;
    type: IncidentType;
    description: string;
  }): Promise<Incident> {
    const { authorId, target, type } = input;
    const description = input.description.trim();
    if (!authorId.trim()) throw new Error('Zaloguj się, aby dodać zgłoszenie.');
    if (!INCIDENT_TYPES.includes(type) || !description || description.length > INCIDENT_DESCRIPTION_LIMIT) {
      throw new Error('Wybierz rodzaj i wpisz opis zgłoszenia (maks. 500 znaków).');
    }

    const position = await this.location.getCurrentPosition();
    if (!position) throw new Error('Zezwól na dostęp do lokalizacji, aby wysłać zgłoszenie.');
    if (position.accuracy !== null && position.accuracy > INCIDENT_RADIUS_METRES) {
      throw new Error('Lokalizacja jest zbyt niedokładna. Poczekaj na sygnał GPS i spróbuj ponownie.');
    }

    const now = Date.now();
    const destination = await this.resolveTarget(target, now);
    if (position.exactDistanceToInMeters(destination.coordinates) - INCIDENT_RADIUS_METRES > 1e-9) {
      throw new Error('Zgłoszenie możesz dodać w odległości do 150 m od przystanku lub pojazdu.');
    }

    return {
      id: this.ids.createId(),
      authorId,
      target: { kind: target.kind, id: target.id },
      targetLabel: destination.label,
      type,
      description,
      createdAt: now,
    };
  }

  private async resolveTarget(target: IncidentTarget, now: number) {
    if (target.kind === 'stop') {
      const stop = (await this.stops.getAllStops()).find((item) => item.stopId === target.id);
      if (!stop) throw new Error('Nie znaleziono przystanku. Odśwież jego listę.');
      return { label: stop.stopName, coordinates: stop.coordinates };
    }

    const vehicle = await this.vehicles.findVehicle(target.id);
    if (!vehicle || !isFreshVehicle(vehicle, now)) {
      throw new Error('Brak aktualnej pozycji pojazdu. Odśwież mapę lub wybierz przystanek.');
    }
    return { label: `Linia ${vehicle.line} · ${vehicle.code}`, coordinates: vehicle.coordinates };
  }
}
