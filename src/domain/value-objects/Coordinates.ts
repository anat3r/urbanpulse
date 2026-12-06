export class Coordinates {
  constructor(
    public readonly latitude: number,
    public readonly longitude: number,
    public readonly accuracy: number | null = null
  ) {
    if (!Number.isFinite(latitude) || latitude < -90 || latitude > 90) {
      throw new Error(`Nieprawidłowa szerokość geograficzna (latitude): ${latitude}`);
    }
    if (!Number.isFinite(longitude) || longitude < -180 || longitude > 180) {
      throw new Error(`Nieprawidłowa długość geograficzna (longitude): ${longitude}`);
    }
    if (accuracy !== null && (!Number.isFinite(accuracy) || accuracy < 0)) {
      throw new Error(`Nieprawidłowa dokładność lokalizacji (accuracy): ${accuracy}`);
    }
  }

  public equals(other: Coordinates | null | undefined): boolean {
    return other !== null && other !== undefined &&
      this.latitude === other.latitude && this.longitude === other.longitude;
  }

  public distanceToInMeters(other: Coordinates): number {
    return Math.round(this.exactDistanceToInMeters(other));
  }

  public exactDistanceToInMeters(other: Coordinates): number {
    const toRadians = (degrees: number) => (degrees * Math.PI) / 180;
    const latitudeDelta = toRadians(other.latitude - this.latitude);
    const longitudeDelta = toRadians(other.longitude - this.longitude);
    const a = Math.sin(latitudeDelta / 2) ** 2 +
      Math.cos(toRadians(this.latitude)) * Math.cos(toRadians(other.latitude)) *
      Math.sin(longitudeDelta / 2) ** 2;

    return 6371000 * 2 * Math.asin(Math.sqrt(Math.min(1, a)));
  }
}
