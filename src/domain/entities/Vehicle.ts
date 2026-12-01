import type { Coordinates } from '../value-objects/Coordinates';

export interface Vehicle {
  readonly id: number;
  readonly code: string;
  readonly line: string;
  readonly destination: string;
  readonly coordinates: Coordinates;
  readonly delaySeconds: number | null;
  readonly updatedAt: number;
}

export function isFreshVehicle(vehicle: Vehicle, now: number): boolean {
  const age = now - vehicle.updatedAt;
  return age >= -30_000 && age <= 120_000;
}
