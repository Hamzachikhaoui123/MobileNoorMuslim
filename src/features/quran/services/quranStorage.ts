import AsyncStorage from '@react-native-async-storage/async-storage';
import type {
  QuranBookmark,
  QuranLastRead,
  SurahSummary,
} from '../types/quran';

const KEYS = {
  surahs: '@noormuslim/quran/surahs-v1',
  lastRead: '@noormuslim/quran/last-read-v1',
  bookmarks: '@noormuslim/quran/bookmarks-v1',
} as const;

function parseJson<T>(value: string | null): T | null {
  if (!value) {
    return null;
  }

  try {
    return JSON.parse(value) as T;
  } catch {
    return null;
  }
}

export async function getCachedSurahs(): Promise<SurahSummary[] | null> {
  const value = await AsyncStorage.getItem(KEYS.surahs);
  const parsed = parseJson<SurahSummary[]>(value);
  return Array.isArray(parsed) && parsed.length === 114 ? parsed : null;
}

export async function cacheSurahs(surahs: SurahSummary[]): Promise<void> {
  await AsyncStorage.setItem(KEYS.surahs, JSON.stringify(surahs));
}

export async function getLastRead(): Promise<QuranLastRead | null> {
  const value = await AsyncStorage.getItem(KEYS.lastRead);
  return parseJson<QuranLastRead>(value);
}

export async function saveLastRead(lastRead: QuranLastRead): Promise<void> {
  await AsyncStorage.setItem(KEYS.lastRead, JSON.stringify(lastRead));
}

export async function getBookmarks(): Promise<QuranBookmark[]> {
  const value = await AsyncStorage.getItem(KEYS.bookmarks);
  const parsed = parseJson<QuranBookmark[]>(value);
  return Array.isArray(parsed) ? parsed : [];
}

export async function toggleBookmark(
  bookmark: QuranBookmark,
): Promise<QuranBookmark[]> {
  const current = await getBookmarks();
  const exists = current.some(
    item => item.ayahGlobalNumber === bookmark.ayahGlobalNumber,
  );

  const updated = exists
    ? current.filter(item => item.ayahGlobalNumber !== bookmark.ayahGlobalNumber)
    : [bookmark, ...current];

  await AsyncStorage.setItem(KEYS.bookmarks, JSON.stringify(updated));
  return updated;
}
