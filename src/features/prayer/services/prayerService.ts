
import AsyncStorage from '@react-native-async-storage/async-storage';

export interface CityLocation {
  city: string;
  country: string;
  countryCode: string;
}

export interface PrayerTimings {
  Fajr: string;
  Sunrise: string;
  Dhuhr: string;
  Asr: string;
  Maghrib: string;
  Isha: string;
}

export interface PrayerDay {
  timings: PrayerTimings;
  hijriDate: string;
  hijriMonth: string;
  hijriYear: string;
}

interface AladhanDay {
  timings: {
    Fajr?: string;
    Sunrise?: string;
    Dhuhr?: string;
    Asr?: string;
    Maghrib?: string;
    Isha?: string;
  };
  date: {
    gregorian: {
      date: string;
    };
    hijri: {
      date: string;
      year: string;
      month?: {
        ar?: string;
      };
    };
  };
}

interface AladhanMonthlyResponse {
  code: number;
  status?: string;
  data: AladhanDay[];
}

const CACHE_PREFIX = '@noormuslim/prayer/monthly-v1/';
const CALCULATION_METHOD = 3;

class PrayerService {
  /**
   * Convertir les coordonnées GPS en ville et pays.
   */
  static async getCityAndCountry(
    latitude: number,
    longitude: number,
  ): Promise<CityLocation> {
    const url =
      `https://api.bigdatacloud.net/data/reverse-geocode-client` +
      `?latitude=${latitude}` +
      `&longitude=${longitude}` +
      `&localityLanguage=fr`;

    try {
      const response = await fetch(url);

      if (!response.ok) {
        throw new Error(
          `Erreur géolocalisation HTTP ${response.status}`,
        );
      }

      const data = await response.json();

      return {
        city:
          data.city ||
          data.locality ||
          data.localityInfo?.administrative?.[0]?.name ||
          'Ville inconnue',

        country: data.countryName || 'Pays inconnu',

        countryCode: data.countryCode || '',
      };
    } catch (error) {
      console.error('❌ Erreur reverse geocoding:', error);
      throw error;
    }
  }

  /**
   * Générer une date DD-MM-YYYY.
   */
  private static formatApiDate(date: Date): string {
    const day = String(date.getDate()).padStart(2, '0');
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const year = date.getFullYear();

    return `${day}-${month}-${year}`;
  }

  /**
   * Générer une clé de date YYYY-MM.
   */
  private static getMonthKey(date: Date): string {
    const month = String(date.getMonth() + 1).padStart(2, '0');

    return `${date.getFullYear()}-${month}`;
  }

  /**
   * Générer une clé de cache liée aux coordonnées.
   */
  private static getCacheKey(
    latitude: number,
    longitude: number,
    date: Date,
  ): string {
    const lat = latitude.toFixed(4);
    const lon = longitude.toFixed(4);
    const month = this.getMonthKey(date);

    return `${CACHE_PREFIX}${lat}_${lon}_${month}_method${CALCULATION_METHOD}`;
  }

  /**
   * Nettoyer un horaire reçu depuis Aladhan.
   */
  private static cleanTime(value?: string): string {
    if (!value) {
      return '--:--';
    }

    const match = value.match(/\b(\d{1,2}):(\d{2})\b/);

    if (!match) {
      return '--:--';
    }

    return `${match[1].padStart(2, '0')}:${match[2]}`;
  }

  /**
   * Transformer une journée Aladhan en PrayerDay.
   */
  private static mapPrayerDay(
    data: AladhanDay,
  ): PrayerDay {
    const timings = data.timings;
    const hijri = data.date?.hijri;

    if (!timings || !hijri) {
      throw new Error('Données Aladhan incomplètes.');
    }

    return {
      timings: {
        Fajr: this.cleanTime(timings.Fajr),
        Sunrise: this.cleanTime(timings.Sunrise),
        Dhuhr: this.cleanTime(timings.Dhuhr),
        Asr: this.cleanTime(timings.Asr),
        Maghrib: this.cleanTime(timings.Maghrib),
        Isha: this.cleanTime(timings.Isha),
      },

      hijriDate: hijri.date || '',
      hijriMonth: hijri.month?.ar || '',
      hijriYear: hijri.year || '',
    };
  }

  /**
   * Lire les horaires mensuels enregistrés.
   */
  private static async getCachedMonth(
    cacheKey: string,
  ): Promise<AladhanDay[] | null> {
    try {
      const cached = await AsyncStorage.getItem(cacheKey);

      if (!cached) {
        return null;
      }

      const parsed = JSON.parse(cached);

      if (
        !Array.isArray(parsed) ||
        parsed.length === 0
      ) {
        return null;
      }


      return parsed as AladhanDay[];
    } catch (error) {
      console.warn('⚠️ Erreur lecture cache horaires:', error);

      return null;
    }
  }

  /**
   * Enregistrer les horaires mensuels.
   */
  private static async saveCachedMonth(
    cacheKey: string,
    data: AladhanDay[],
  ): Promise<void> {
    try {
      await AsyncStorage.setItem(
        cacheKey,
        JSON.stringify(data),
      );

    } catch (error) {
      console.warn('⚠️ Erreur sauvegarde cache horaires:', error);
    }
  }

  /**
   * Récupérer tous les horaires du mois depuis Aladhan.
   */
  private static async fetchMonthlyPrayerTimes(
    latitude: number,
    longitude: number,
    date: Date,
  ): Promise<AladhanDay[]> {
    const year = date.getFullYear();
    const month = date.getMonth() + 1;

    const url =
      `https://api.aladhan.com/v1/calendar/${year}/${month}` +
      `?latitude=${latitude}` +
      `&longitude=${longitude}` +
      `&method=${CALCULATION_METHOD}`;


    const response = await fetch(url);


    const responseText = await response.text();

    if (!response.ok) {
      console.error(
        '❌ ALADHAN MONTHLY ERROR:',
        response.status,
        responseText,
      );

      throw new Error(
        `Aladhan HTTP ${response.status}: ${responseText}`,
      );
    }

    let result: AladhanMonthlyResponse;

    try {
      result = JSON.parse(responseText);
    } catch {
      throw new Error('Réponse mensuelle Aladhan invalide.');
    }

    if (
      result.code !== 200 ||
      !Array.isArray(result.data) ||
      result.data.length === 0
    ) {
      throw new Error(
        result.status || 'Horaires mensuels indisponibles.',
      );
    }

    return result.data;
  }

  /**
   * Récupérer les horaires d'une journée.
   *
   * 1. Vérifier le cache mensuel.
   * 2. Si absent, appeler Aladhan une seule fois pour le mois.
   * 3. En cas d'erreur API, utiliser le cache s'il existe.
   */
  static async getPrayerTimes(
    latitude: number,
    longitude: number,
    requestedDate: Date = new Date(),
  ): Promise<PrayerDay> {
    if (
      !Number.isFinite(latitude) ||
      !Number.isFinite(longitude) ||
      latitude < -90 ||
      latitude > 90 ||
      longitude < -180 ||
      longitude > 180
    ) {
      throw new Error('Coordonnées GPS invalides.');
    }

    if (Number.isNaN(requestedDate.getTime())) {
      throw new Error('Date demandée invalide.');
    }

    const cacheKey = this.getCacheKey(
      latitude,
      longitude,
      requestedDate,
    );

    const requestedDateString = this.formatApiDate(requestedDate);

    try {
      // 1. Lire le cache.
      let monthlyData = await this.getCachedMonth(cacheKey);

      // 2. Si le cache est absent, appeler Aladhan.
      if (!monthlyData) {
        try {
          monthlyData = await this.fetchMonthlyPrayerTimes(
            latitude,
            longitude,
            requestedDate,
          );

          // Sauvegarder pour les prochaines utilisations.
          await this.saveCachedMonth(cacheKey, monthlyData);
        } catch (apiError) {
          console.error('❌ Impossible de récupérer le mois Aladhan:', apiError);

          throw apiError;
        }
      }

      // 3. Trouver la journée demandée.
      const requestedDay = monthlyData.find(
        item =>
          item.date?.gregorian?.date === requestedDateString,
      );

      if (!requestedDay) {
        throw new Error(
          `Aucun horaire trouvé pour le ${requestedDateString}.`,
        );
      }

      // 4. Transformer et retourner.
      const prayerDay = this.mapPrayerDay(requestedDay);



      return prayerDay;
    } catch (error) {
      console.error(
        `❌ Erreur horaires ${requestedDateString}:`,
        error,
      );

      throw error;
    }
  }

  /**
   * Supprimer le cache mensuel des horaires.
   * À utiliser uniquement si nécessaire.
   */
static async clearPrayerCache(): Promise<void> {
  try {
    const keys = await AsyncStorage.getAllKeys();

    const prayerKeys = keys.filter(key =>
      key.startsWith(CACHE_PREFIX),
    );

    for (const key of prayerKeys) {
      await AsyncStorage.removeItem(key);
    }


  } catch (error) {
    console.error('❌ Erreur suppression cache:', error);
    throw error;
  }
}
}

export default PrayerService;
