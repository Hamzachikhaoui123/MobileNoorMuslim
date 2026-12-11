export type RevelationType = 'Meccan' | 'Medinan' | string;

export interface SurahSummary {
  number: number;
  name: string;
  englishName: string;
  englishNameTranslation: string;
  numberOfAyahs: number;
  revelationType: RevelationType;
}

export interface QuranAyah {
  number: number;
  text: string;
  numberInSurah: number;
  juz?: number;
  manzil?: number;
  page?: number;
  ruku?: number;
  hizbQuarter?: number;
  sajda?: boolean | { recommended?: boolean; obligatory?: boolean };
}

export interface SurahDetail extends SurahSummary {
  ayahs: QuranAyah[];
}

export interface QuranLastRead {
  surahNumber: number;
  ayahNumber: number;
  updatedAt: string;
}

export interface QuranBookmark {
  surahNumber: number;
  surahName: string;
  ayahNumber: number;
  ayahGlobalNumber: number;
  ayahText: string;
  savedAt: string;
}

export interface QuranApiResponse<T> {
  code: number;
  status: string;
  data: T;
}

export interface QuranSearchMatch {
  number: number;
  text: string;
  numberInSurah: number;
  surah: {
    number: number;
    name: string;
    englishName?: string;
  };
}

export interface QuranSearchPayload {
  count: number;
  matches: QuranSearchMatch[];
}
