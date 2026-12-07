
export interface CityLocation {
  city: string;
  country: string;
  countryCode: string;
}

export interface PrayerTimings {
  Fajr: string;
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
      throw new Error('Impossible de récupérer la ville et le pays.');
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
   */
  static async getPrayerTimes(
    latitude: number,
    longitude: number,
  ): Promise<PrayerDay> {
    const today = new Date();

    const day = String(today.getDate()).padStart(2, '0');
    const month = String(today.getMonth() + 1).padStart(2, '0');
    const year = today.getFullYear();

    const date = `${day}-${month}-${year}`;

    // Méthode 3 : Muslim World League.
    const url =
      `https://api.aladhan.com/v1/timings/${date}` +
      `?latitude=${latitude}&longitude=${longitude}&method=3`;

    const response = await fetch(url);

    if (!response.ok) {
      throw new Error('Impossible de récupérer les horaires de prière.');
    }

    const result = await response.json();

    if (result.code !== 200 || !result.data) {
      throw new Error('Réponse invalide du service des horaires.');
    }

    const data = result.data;
    const timings = data.timings;
    const hijri = data.date.hijri;

    const cleanTime = (value: string): string =>
      value?.split(' ')[0] || '--:--';

    return {
      timings: {
        Fajr: cleanTime(timings.Fajr),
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
