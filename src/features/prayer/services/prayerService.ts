
export interface PrayerTimings {
  Fajr: string;
  Sunrise: string;
  Dhuhr: string;
  Asr: string;
  Maghrib: string;
  Isha: string;
}

export interface PrayerApiResponse {
  code: number;
  status: string;
  data: {
    timings: PrayerTimings;
    date: {
      readable: string;
      hijri: {
        date: string;
        day: string;
        month: {
          number: number;
          en: string;
          ar: string;
        };
        year: string;
      };
    };
    meta: {
      timezone: string;
      method: {
        id: number;
        name: string;
      };
    };
  };
}

export interface PrayerData {
  timings: PrayerTimings;
  hijriDate: string;
  hijriMonth: string;
  hijriYear: string;
  timezone: string;
  location: string;
}

const BASE_URL = 'https://api.aladhan.com/v1';

const CITY = 'Sfax';
const COUNTRY = 'Tunisia';
const METHOD = 3;

const getFormattedDate = (): string => {
  const date = new Date();

  const day = String(date.getDate()).padStart(2, '0');
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const year = date.getFullYear();

  return `${day}-${month}-${year}`;
};

const cleanTime = (time: string): string => {
  return time.split(' ')[0];
};

export const getPrayerTimes = async (): Promise<PrayerData> => {
  const date = getFormattedDate();

  const url =
    `${BASE_URL}/timingsByCity/${date}` +
    `?city=${encodeURIComponent(CITY)}` +
    `&country=${encodeURIComponent(COUNTRY)}` +
    `&method=${METHOD}`;

  const response = await fetch(url);

  if (!response.ok) {
    throw new Error(
      `Erreur API horaires de prière : ${response.status}`,
    );
  }

  const result: PrayerApiResponse = await response.json();

  if (result.code !== 200 || !result.data?.timings) {
    throw new Error('Impossible de récupérer les horaires de prière.');
  }

  const timings = result.data.timings;

  return {
    timings: {
      Fajr: cleanTime(timings.Fajr),
      Sunrise: cleanTime(timings.Sunrise),
      Dhuhr: cleanTime(timings.Dhuhr),
      Asr: cleanTime(timings.Asr),
      Maghrib: cleanTime(timings.Maghrib),
      Isha: cleanTime(timings.Isha),
    },
    hijriDate: result.data.date.hijri.date,
    hijriMonth: result.data.date.hijri.month.ar,
    hijriYear: result.data.date.hijri.year,
    timezone: result.data.meta.timezone,
    location: `${CITY}, ${COUNTRY}`,
  };
};
