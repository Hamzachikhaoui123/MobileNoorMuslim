
import {PermissionsAndroid, Platform} from 'react-native';
import Geolocation from 'react-native-geolocation-service';

export interface LocationResult {
  latitude: number;
  longitude: number;
  accuracy: number | null;
}

class LocationService {
  /**
   * Demande l'autorisation GPS sur Android.
   */
  static async requestPermission(): Promise<boolean> {
    if (Platform.OS !== 'android') {
      return true;
    }

    try {
      const permissions = await PermissionsAndroid.requestMultiple([
        PermissionsAndroid.PERMISSIONS.ACCESS_FINE_LOCATION,
        PermissionsAndroid.PERMISSIONS.ACCESS_COARSE_LOCATION,
      ]);

      const fineGranted =
        permissions[
          PermissionsAndroid.PERMISSIONS.ACCESS_FINE_LOCATION
        ] === PermissionsAndroid.RESULTS.GRANTED;

      const coarseGranted =
        permissions[
          PermissionsAndroid.PERMISSIONS.ACCESS_COARSE_LOCATION
        ] === PermissionsAndroid.RESULTS.GRANTED;

      return fineGranted || coarseGranted;
    } catch (error) {
      console.error('Erreur permission GPS:', error);
      return false;
    }
  }

  /**
   * Récupère la position actuelle du téléphone.
   */
  static async getCurrentLocation(): Promise<LocationResult> {
    const hasPermission = await this.requestPermission();

    if (!hasPermission) {
      throw new Error('LOCATION_PERMISSION_DENIED');
    }

    return new Promise((resolve, reject) => {
      Geolocation.getCurrentPosition(
        position => {
          resolve({
            latitude: position.coords.latitude,
            longitude: position.coords.longitude,
            accuracy: position.coords.accuracy ?? null,
          });
        },
        error => {
          console.error('Erreur GPS:', error.code, error.message);
          reject(error);
        },
        {
          enableHighAccuracy: true,
          timeout: 20000,
          maximumAge: 10000,
          showLocationDialog: true,
          forceRequestLocation: true,
        },
      );
    });
  }
}

export default LocationService;
