import AsyncStorage from '@react-native-async-storage/async-storage';
import {LocationResult} from './LocationService';

const LOCATION_KEY = '@NoorMuslim:saved_location';

export interface SavedLocation extends LocationResult {
  savedAt: string;
}

class LocationStorageService {
  // Enregistrer la localisation
  static async saveLocation(location: LocationResult): Promise<void> {
    try {
      const savedLocation: SavedLocation = {
        ...location,
        savedAt: new Date().toISOString(),
      };

      await AsyncStorage.setItem(
        LOCATION_KEY,
        JSON.stringify(savedLocation),
      );
    } catch (error) {
      console.error('Erreur sauvegarde localisation:', error);
      throw error;
    }
  }

  // Récupérer la dernière localisation
  static async getLocation(): Promise<SavedLocation | null> {
    try {
      const value = await AsyncStorage.getItem(LOCATION_KEY);

      if (!value) {
        return null;
      }

      const location = JSON.parse(value) as SavedLocation;

      if (
        typeof location.latitude !== 'number' ||
        typeof location.longitude !== 'number'
      ) {
        return null;
      }

      return location;
    } catch (error) {
      console.error('Erreur récupération localisation:', error);
      return null;
    }
  }

  // Supprimer la localisation
  static async removeLocation(): Promise<void> {
    try {
      await AsyncStorage.removeItem(LOCATION_KEY);
    } catch (error) {
      console.error('Erreur suppression localisation:', error);
      throw error;
    }
  }
}

export default LocationStorageService;