import * as Location from 'expo-location';

import type { ILocationService } from '../../domain/repositories/ILocationService';
import { Coordinates } from '../../domain/value-objects/Coordinates';

export class ExpoLocationService implements ILocationService {
  async requestPermissions(): Promise<boolean> {
    const current = await Location.getForegroundPermissionsAsync();
    if (current.granted || !current.canAskAgain) return current.granted;
    return (await Location.requestForegroundPermissionsAsync()).granted;
  }

  async getCurrentPosition(): Promise<Coordinates | null> {
    if (!(await this.requestPermissions())) return null;
    if (!(await Location.hasServicesEnabledAsync())) {
      throw new Error('Włącz usługę lokalizacji w ustawieniach telefonu.');
    }
    let timer: ReturnType<typeof setTimeout> | undefined;
    try {
      const timeout = new Promise<never>((_resolve, reject) => {
        timer = setTimeout(() => reject(new Error('Brak sygnału GPS. Spróbuj ponownie na otwartej przestrzeni.')), 12_000);
      });
      const position = await Promise.race([
        Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.High }),
        timeout,
      ]);
      return new Coordinates(position.coords.latitude, position.coords.longitude, position.coords.accuracy);
    } finally {
      clearTimeout(timer);
    }
  }
}
