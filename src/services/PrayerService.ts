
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

interface ReverseGeocodingResponse {
  city?: string;
  locality?: string;
  countryName?: string;
  countryCode?: string;
  localityInfo?: {
    administrative?: Array<{
      name?: string;
    }>;
  };
}

interface AladhanResponse {
  code: number;
  data?: {
    timings: {
      Fajr: string;
      Sunrise: string;
      Dhuhr: string;
      Asr: string;
      Maghrib: string;
      Isha: string;
    };
    date: {
      hijri: {
        date: string;
        year: string;
        month: {
          ar: string;
        };
      };
    };
  };
}

class PrayerService {
  /**
   * Récupérer la ville et le pays à partir des coordonnées GPS.
   */
  static async getCityAndCountry(
    latitude: number,
    longitude: number,
  ): Promise<CityLocation> {
    const url =
      'https://api.bigdatacloud.net/data/reverse-geocode-client' +
      `?latitude=${latitude}` +
      `&longitude=${longitude}` +
      '&localityLanguage=fr';

    const response = await fetch(url);

    if (!response.ok) {
      throw new Error(
        'Impossible de récupérer la ville et le pays.',
      );
    }

    const data =
      (await response.json()) as ReverseGeocodingResponse;

    return {
      city:
        data.city ||
        data.locality ||
        data.localityInfo?.administrative?.[0]?.name ||
        'Ville inconnue',

      country: data.countryName || 'Pays inconnu',

      countryCode: data.countryCode || '',
    };
  }

  /**
   * Récupérer les horaires de prière pour une date donnée.
   *
   * Par défaut : aujourd'hui.
   * Possibilité de demander demain ou une autre date.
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

    const day = String(
      requestedDate.getDate(),
    ).padStart(2, '0');

    const month = String(
      requestedDate.getMonth() + 1,
    ).padStart(2, '0');

    const year = requestedDate.getFullYear();

    const date = `${day}-${month}-${year}`;

    // Méthode 3 : Muslim World League.
    const url =
      `https://api.aladhan.com/v1/timings/${date}` +
      `?latitude=${latitude}` +
      `&longitude=${longitude}` +
      '&method=3';

    const response = await fetch(url);

    if (!response.ok) {
      throw new Error(
        'Impossible de récupérer les horaires de prière.',
      );
    }

    const result =
      (await response.json()) as AladhanResponse;

    if (result.code !== 200 || !result.data) {
      throw new Error(
        'Réponse invalide du service des horaires.',
      );
    }

    const timings = result.data.timings;
    const hijri = result.data.date.hijri;

    const cleanTime = (value?: string): string => {
      return value?.split(' ')[0] || '--:--';
    };

    return {
      timings: {
        Fajr: cleanTime(timings.Fajr),
        Sunrise: cleanTime(timings.Sunrise),
        Dhuhr: cleanTime(timings.Dhuhr),
        Asr: cleanTime(timings.Asr),
        Maghrib: cleanTime(timings.Maghrib),
        Isha: cleanTime(timings.Isha),
      },

      hijriDate: hijri.date,
      hijriMonth: hijri.month.ar,
      hijriYear: hijri.year,
    };
  }
}

export default PrayerService;
