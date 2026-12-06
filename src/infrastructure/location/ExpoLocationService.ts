import * as Location from 'expo-location';

import type { ILocationService } from '../../domain/repositories/ILocationService';
import { Coordinates } from '../../domain/value-objects/Coordinates';

export class ExpoLocationService implements ILocationService {
  async requestPermissions(): Promise<boolean> {
    const result = await Location.requestForegroundPermissionsAsync();
    return result.status === Location.PermissionStatus.GRANTED;
  }

  async getCurrentPosition(): Promise<Coordinates | null> {
    if (!(await this.requestPermissions())) return null;
    const location = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
    return new Coordinates(location.coords.latitude, location.coords.longitude, location.coords.accuracy);
  }
}
