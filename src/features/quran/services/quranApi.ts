import type {
  QuranApiResponse,
  SurahDetail,
  SurahSummary,
  QuranAyah,
  QuranSearchPayload,
  QuranSearchMatch,
} from '../types/quran';
import AsyncStorage from '@react-native-async-storage/async-storage';

const API_BASE_URL = 'https://api.alquran.cloud/v1';
const SURAH_CACHE_PREFIX = '@noormuslim/quran/surah-v1/';

async function request<T>(url: string): Promise<T> {
  const response = await fetch(url, {
    method: 'GET',
    headers: {
      Accept: 'application/json',
    },
  });

  if (!response.ok) {
    throw new Error(`Erreur réseau (${response.status}).`);
  }

  const payload = (await response.json()) as QuranApiResponse<T>;
  if (payload.code !== 200 || payload.data == null) {
    throw new Error('La source du Coran a retourné une réponse invalide.');
  }

  return payload.data;
}

export async function getSurahs(): Promise<SurahSummary[]> {
  const surahs = await request<SurahSummary[]>(`${API_BASE_URL}/surah`);

  if (!Array.isArray(surahs) || surahs.length !== 114) {
    throw new Error('La liste reçue ne contient pas les 114 sourates.');
  }

  return surahs;
}

export async function getSurah(surahNumber: number): Promise<SurahDetail> {
  if (!Number.isInteger(surahNumber) || surahNumber < 1 || surahNumber > 114) {
    throw new Error('Numéro de sourate invalide.');
  }

  const cacheKey = `${SURAH_CACHE_PREFIX}${surahNumber}`;
  const cachedValue = await AsyncStorage.getItem(cacheKey);

  if (cachedValue) {
    try {
      const cachedSurah = JSON.parse(cachedValue) as SurahDetail;
      if (
        cachedSurah.number === surahNumber &&
        Array.isArray(cachedSurah.ayahs) &&
        cachedSurah.numberOfAyahs === cachedSurah.ayahs.length &&
        cachedSurah.ayahs.length > 0
      ) {
        return cachedSurah;
      }
    } catch {
      await AsyncStorage.removeItem(cacheKey);
    }
  }

  const surah = await request<SurahDetail>(
    `${API_BASE_URL}/surah/${surahNumber}/quran-uthmani`,
  );

  if (
    surah.number !== surahNumber ||
    !Array.isArray(surah.ayahs) ||
    surah.ayahs.length !== surah.numberOfAyahs
  ) {
    throw new Error('Les versets reçus ne correspondent pas à la sourate demandée.');
  }

  // Cache is best-effort: storage failure must not prevent online reading.
  try {
    await AsyncStorage.setItem(cacheKey, JSON.stringify(surah));
  } catch {
    // Keep the freshly fetched surah available for this session.
  }
  return surah;
}

export async function searchAyahs(keyword: string): Promise<QuranSearchMatch[]> {
  const cleanedKeyword = keyword.trim();
  if (cleanedKeyword.length < 2) {
    return [];
  }

  const encodedKeyword = encodeURIComponent(cleanedKeyword);
  const result = await request<QuranSearchPayload>(
    `${API_BASE_URL}/search/${encodedKeyword}/all/quran-uthmani`,
  );

  return Array.isArray(result.matches) ? result.matches : [];
}

export async function getBasmalaText(): Promise<string> {
  const firstAyah = await request<QuranAyah>(`${API_BASE_URL}/ayah/1/quran-uthmani`);
  return firstAyah.text;
}

export function getSurahAudioUrl(surahNumber: number): string {
  if (!Number.isInteger(surahNumber) || surahNumber < 1 || surahNumber > 114) {
    throw new Error('Numéro de sourate invalide.');
  }

  return `https://cdn.islamic.network/quran/audio-surah/128/ar.alafasy/${surahNumber}.mp3`;
}
