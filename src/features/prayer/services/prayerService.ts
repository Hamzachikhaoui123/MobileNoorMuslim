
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

class PrayerService {
  /**
   * Convertit les coordonnées GPS en ville et pays.
   */
  static async getCityAndCountry(
    latitude: number,
    longitude: number,
  ): Promise<CityLocation> {
    const url =
      `https://api.bigdatacloud.net/data/reverse-geocode-client` +
      `?latitude=${latitude}&longitude=${longitude}&localityLanguage=fr`;

    const response = await fetch(url);

    if (!response.ok) {
      throw new Error(
        'Impossible de récupérer la ville et le pays.',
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
  }

  /**
   * Récupère les horaires de prière et la date hégirienne.
   *
   * @param latitude Latitude GPS
   * @param longitude Longitude GPS
   * @param requestedDate Date demandée (aujourd'hui par défaut)
   */
  static async getPrayerTimes(
    latitude: number,
    longitude: number,
    requestedDate: Date = new Date(),
  ): Promise<PrayerDay> {

    // Format attendu par Aladhan : DD-MM-YYYY
    // On utilise les dates locales pour éviter les décalages UTC.
    const day = String(requestedDate.getDate()).padStart(2, '0');
    const month = String(requestedDate.getMonth() + 1).padStart(2, '0');
    const year = requestedDate.getFullYear();

    const date = `${day}-${month}-${year}`;

    // Méthode 3 : Muslim World League.
    const url =
      `https://api.aladhan.com/v1/timings/${date}` +
      `?latitude=${latitude}&longitude=${longitude}&method=3`;

    const response = await fetch(url);

    if (!response.ok) {
      throw new Error(
        'Impossible de récupérer les horaires de prière.',
      );
    }

    const result = await response.json();

    if (result.code !== 200 || !result.data) {
      throw new Error(
        'Réponse invalide du service des horaires.',
      );
    }

    const data = result.data;
    const timings = data.timings;
    const hijri = data.date.hijri;

    const cleanTime = (value: string): string =>
      value?.split(' ')[0] || '--:--';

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
