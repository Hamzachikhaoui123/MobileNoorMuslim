
import type {
  QuranApiResponse,
  SurahDetail,
  SurahSummary,
  QuranAyah,
  QuranSearchPayload,
  QuranSearchMatch,
} from '../types/quran';

import AsyncStorage from '@react-native-async-storage/async-storage';

// ============================================
// ALQURAN CLOUD API
// ============================================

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
    throw new Error(
      'La source du Coran a retourné une réponse invalide.',
    );
  }

  return payload.data;
}

// ============================================
// LISTE DES SOURATES
// ============================================

export async function getSurahs(): Promise<SurahSummary[]> {
  const surahs = await request<SurahSummary[]>(
    `${API_BASE_URL}/surah`,
  );

  if (!Array.isArray(surahs) || surahs.length !== 114) {
    throw new Error(
      'La liste reçue ne contient pas les 114 sourates.',
    );
  }

  return surahs;
}

// ============================================
// DÉTAIL D'UNE SOURATE
// ============================================

export async function getSurah(
  surahNumber: number,
): Promise<SurahDetail> {
  if (
    !Number.isInteger(surahNumber) ||
    surahNumber < 1 ||
    surahNumber > 114
  ) {
    throw new Error('Numéro de sourate invalide.');
  }

  const cacheKey = `${SURAH_CACHE_PREFIX}${surahNumber}`;

  let cachedValue: string | null = null;

  try {
    cachedValue = await AsyncStorage.getItem(cacheKey);
  } catch {
    // Continuer avec la source réseau.
  }

  if (cachedValue) {
    try {
      const cachedSurah = JSON.parse(
        cachedValue,
      ) as SurahDetail;

      if (
        cachedSurah.number === surahNumber &&
        Array.isArray(cachedSurah.ayahs) &&
        cachedSurah.numberOfAyahs === cachedSurah.ayahs.length &&
        cachedSurah.ayahs.length > 0
      ) {
        return cachedSurah;
      }
    } catch {
      try {
        await AsyncStorage.removeItem(cacheKey);
      } catch {
        // Ignorer une erreur de cache.
      }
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
    throw new Error(
      'Les versets reçus ne correspondent pas à la sourate demandée.',
    );
  }

  try {
    await AsyncStorage.setItem(
      cacheKey,
      JSON.stringify(surah),
    );
  } catch {
    // La lecture reste disponible si le cache échoue.
  }

  return surah;
}

// ============================================
// RECHERCHE DE VERSETS
// ============================================

export async function searchAyahs(
  keyword: string,
): Promise<QuranSearchMatch[]> {
  const cleanedKeyword = keyword.trim();

  if (cleanedKeyword.length < 2) {
    return [];
  }

  const encodedKeyword = encodeURIComponent(cleanedKeyword);

  const result = await request<QuranSearchPayload>(
    `${API_BASE_URL}/search/${encodedKeyword}/all/quran-uthmani`,
  );

  return Array.isArray(result.matches)
    ? result.matches
    : [];
}

// ============================================
// BASMALA
// ============================================

export async function getBasmalaText(): Promise<string> {
  const firstAyah = await request<QuranAyah>(
    `${API_BASE_URL}/ayah/1/quran-uthmani`,
  );

  return firstAyah.text;
}

// ============================================
// ANCIEN AUDIO ALAFASY - FALLBACK
// ============================================

export function getSurahAudioUrl(
  surahNumber: number,
): string {
  if (
    !Number.isInteger(surahNumber) ||
    surahNumber < 1 ||
    surahNumber > 114
  ) {
    throw new Error('Numéro de sourate invalide.');
  }

  return (
    `https://cdn.islamic.network/quran/audio-surah/128/` +
    `ar.alafasy/${surahNumber}.mp3`
  );
}

// ============================================
// MP3QURAN API V4
// ============================================

const MP3QURAN_API = 'https://api.mp3quran.net/v4';

// Le lecteur actuel est associé au texte Uthmani/Hafs.
export const QURAN_RIWAYAH = 'hafs_an_asim';

// ============================================
// TYPES RÉCITEURS
// ============================================

export interface QuranReciterOption {
  reciterCode: string;
  recitationCode: string;
  name: string;
  nameLatin: string;
  riwayahCode: string;
  style: string;
  availableSurahs: number[] | null;
}

interface Mp3QuranEnvelope<T> {
  data?: T;
  error?: {
    code?: string;
    message?: string;
    field?: string;
  };
}

interface Mp3QuranReciter {
  code: string;
  name: string;
  name_latin?: string;
}

interface Mp3QuranRecitation {
  code: string;
  style?: string;

  riwayahs?: Array<{
    code: string;
    qiraah?: string;
  }>;

  coverage?: {
    complete?: boolean;
    surahs?: number[] | null;
  };
}

interface Mp3QuranAudioResponse {
  surah: number;

  files?: {
    original?: {
      url?: string;
    };

    mp3_64?: {
      url?: string;
    };
  };
}

// ============================================
// RÉCITEURS À RECHERCHER
// ============================================

// Plusieurs orthographes sont utilisées dans le catalogue.
// Les noms retournés par l'API restent les noms affichés.

const FEATURED_RECITER_SEARCHES: Array<{
  query: string;
  locale: 'ar' | 'en';
}> = [
  // Mishary Alafasy
  {query: 'مشاري العفاسي', locale: 'ar'},
  {query: 'Mishary Alafasy', locale: 'en'},

  // Saud Al-Shuraim
  {query: 'سعود الشريم', locale: 'ar'},
  {query: 'Saud Al-Shuraim', locale: 'en'},

  // Maher Al-Muaiqly
  {query: 'ماهر المعيقلي', locale: 'ar'},
  {query: 'المعيقلي', locale: 'ar'},
  {query: 'Maher Al-Muaiqly', locale: 'en'},
  {query: 'Maher Al-Muaiqili', locale: 'en'},

  // Abdul Rahman Al-Sudais
  {query: 'عبدالرحمن السديس', locale: 'ar'},
  {query: 'Abdul Rahman Al-Sudais', locale: 'en'},

  // Abdul Basit
  {query: 'عبد الباسط', locale: 'ar'},
  {query: 'Abdul Basit', locale: 'en'},

  // Al-Minshawi
  {query: 'المنشاوي', locale: 'ar'},
  {query: 'Minshawi', locale: 'en'},

  // Al-Hussary
  {query: 'محمود خليل الحصري', locale: 'ar'},
  {query: 'Mahmoud Khalil Al-Hussary', locale: 'en'},
];

// ============================================
// REQUÊTE MP3QURAN
// ============================================

async function mp3QuranRequest<T>(
  url: string,
): Promise<T> {
  let response: Response;

  try {
    response = await fetch(url, {
      method: 'GET',
      headers: {
        Accept: 'application/json',
      },
    });
  } catch {
    throw new Error(
      'Impossible de contacter le catalogue MP3Quran.',
    );
  }

  let payload: Mp3QuranEnvelope<T>;

  try {
    payload = (await response.json()) as Mp3QuranEnvelope<T>;
  } catch {
    throw new Error(
      'Réponse JSON invalide du catalogue MP3Quran.',
    );
  }

  if (!response.ok) {
    if (response.status === 429) {
      throw new Error(
        'Trop de requêtes au catalogue. Réessaie dans quelques instants.',
      );
    }

    if (response.status === 503) {
      throw new Error(
        'Le catalogue audio est temporairement indisponible.',
      );
    }

    throw new Error(
      payload.error?.message ||
        `Erreur MP3Quran (${response.status}).`,
    );
  }

  if (payload.data == null) {
    throw new Error(
      payload.error?.message ||
        'Réponse MP3Quran invalide.',
    );
  }

  return payload.data;
}

// ============================================
// CACHE DES RÉCITATEURS
// ============================================

const recitersCache = new Map<
  number,
  QuranReciterOption[]
>();

// ============================================
// NORMALISATION ET IDENTIFICATION
// ============================================

function normalizeReciterName(value: string): string {
  return value
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[\s._-]/g, '');
}

function isFeaturedReciter(
  reciter: Mp3QuranReciter,
): boolean {
  const name = normalizeReciterName(
    `${reciter.name} ${reciter.name_latin || ''}`,
  );

  const isMishary =
    /mishary|mishari|afasy|alafasy|العفاسي|مشاري/.test(name);

  const isShuraim =
    /shuraim|suraim|الشريم/.test(name);

  const isMaher =
    /المعيقلي/.test(name) ||
    (
      /maher/.test(name) &&
      /muaiq|muayq|muaeq|mueaq|moaiq/.test(name)
    );

  const isSudais =
    /sudais|sudays|السديس/.test(name);

  const isAbdulBasit =
    /abdulbasit|عبدالباسط/.test(name);

  const isMinshawi =
    /minshawi|minshawy|المنشاوي/.test(name);

  const isHussary =
    /hussary|husary|حصري|الحصري/.test(name);

  return (
    isMishary ||
    isShuraim ||
    isMaher ||
    isSudais ||
    isAbdulBasit ||
    isMinshawi ||
    isHussary
  );
}

// ============================================
// PRIORITÉ D'AFFICHAGE
// ============================================

function getReciterPriority(
  reciter: Mp3QuranReciter,
): number {
  const name = normalizeReciterName(
    `${reciter.name} ${reciter.name_latin || ''}`,
  );

  if (/afasy|alafasy|العفاسي|مشاري/.test(name)) {
    return 0;
  }

  if (/maher|المعيقلي/.test(name)) {
    return 1;
  }

  if (/shuraim|الشريم/.test(name)) {
    return 2;
  }

  if (/sudais|السديس/.test(name)) {
    return 3;
  }

  if (/abdulbasit|عبدالباسط/.test(name)) {
    return 4;
  }

  if (/minshawi|المنشاوي/.test(name)) {
    return 5;
  }

  if (/hussary|husary|الحصري/.test(name)) {
    return 6;
  }

  return 10;
}

// ============================================
// CHARGER LES RÉCITEURS HAFS
// ============================================

export async function getFeaturedHafsReciters(
  surahNumber: number,
): Promise<QuranReciterOption[]> {
  if (
    !Number.isInteger(surahNumber) ||
    surahNumber < 1 ||
    surahNumber > 114
  ) {
    throw new Error('Numéro de sourate invalide.');
  }

  const cached = recitersCache.get(surahNumber);

  if (cached) {
    return cached;
  }

  // ------------------------------------------
  // 1. Rechercher les réciteurs arabes et latins
  // ------------------------------------------

  const searchResults = await Promise.all(
    FEATURED_RECITER_SEARCHES.map(async search => {
      try {
        const url =
          `${MP3QURAN_API}/reciters` +
          `?q=${encodeURIComponent(search.query)}` +
          `&locale=${search.locale}` +
          '&all=true';

        const data =
          await mp3QuranRequest<Mp3QuranReciter[]>(url);

        return Array.isArray(data) ? data : [];
      } catch (error) {
        console.warn(
          `[MP3QURAN] Recherche "${search.query}" impossible:`,
          error,
        );

        return [];
      }
    }),
  );

  // ------------------------------------------
  // 2. Fusionner tous les résultats
  // ------------------------------------------

  const allReciters = searchResults.flat();

  const recitersMap = new Map<
    string,
    Mp3QuranReciter
  >();

  allReciters.forEach(reciter => {
    if (!reciter?.code) {
      return;
    }

    const existing = recitersMap.get(reciter.code);

    // Préférer les noms arabes lorsqu'un même réciteur
    // est trouvé dans plusieurs recherches.
    if (!existing || !existing.name) {
      recitersMap.set(reciter.code, reciter);
    } else {
      recitersMap.set(reciter.code, {
        ...existing,
        name_latin:
          existing.name_latin || reciter.name_latin,
      });
    }
  });

  const uniqueReciters = Array.from(
    recitersMap.values(),
  );

  // ------------------------------------------
  // 3. Garder les réciteurs demandés
  // ------------------------------------------

  const featuredReciters = uniqueReciters.filter(
    isFeaturedReciter,
  );

  console.log(
    '[QURAN] Réciteurs trouvés:',
    featuredReciters.map(reciter => ({
      code: reciter.code,
      name: reciter.name,
      latin: reciter.name_latin,
    })),
  );

  if (featuredReciters.length === 0) {
    return [];
  }

  // ------------------------------------------
  // 4. Vérifier leurs récitations Hafs
  // ------------------------------------------

  const options = await Promise.all(
    featuredReciters.map(async reciter => {
      try {
        const url =
          `${MP3QURAN_API}/recitations` +
          `?reciter=${encodeURIComponent(reciter.code)}` +
          `&riwayah=${QURAN_RIWAYAH}` +
          `&surah=${surahNumber}` +
          '&all=true';

        const recitations =
          await mp3QuranRequest<Mp3QuranRecitation[]>(url);

        if (!Array.isArray(recitations)) {
          return null;
        }

        const matching = recitations
          .filter(item => {
            const hasHafs = item.riwayahs?.some(
              riwayah =>
                riwayah.code === QURAN_RIWAYAH,
            );

            const coverage = item.coverage?.surahs;

            const hasSurah =
              !Array.isArray(coverage) ||
              coverage.includes(surahNumber);

            return Boolean(hasHafs && hasSurah);
          })
          .sort((a, b) => {
            const rank = (style?: string) => {
              if (style === 'murattal') {
                return 0;
              }

              if (style === 'mujawwad') {
                return 1;
              }

              return 2;
            };

            return rank(a.style) - rank(b.style);
          });

        const selected = matching[0];

        if (!selected) {
          return null;
        }

        const option: QuranReciterOption = {
          reciterCode: reciter.code,
          recitationCode: selected.code,
          name: reciter.name,
          nameLatin: reciter.name_latin || '',
          riwayahCode: QURAN_RIWAYAH,
          style: selected.style || 'unknown',
          availableSurahs:
            selected.coverage?.surahs ?? null,
        };

        return option;
      } catch (error) {
        console.warn(
          `[QURAN] Récitation indisponible pour ${reciter.name}:`,
          error,
        );

        return null;
      }
    }),
  );

  // ------------------------------------------
  // 5. Supprimer les récitations invalides
  // ------------------------------------------

  const result = options.filter(
    (item): item is QuranReciterOption =>
      item !== null,
  );

  // ------------------------------------------
  // 6. Trier les réciteurs
  // ------------------------------------------

  const priorityByCode = new Map(
    featuredReciters.map(reciter => [
      reciter.code,
      getReciterPriority(reciter),
    ]),
  );

  result.sort((a, b) => {
    const priorityA =
      priorityByCode.get(a.reciterCode) ?? 10;

    const priorityB =
      priorityByCode.get(b.reciterCode) ?? 10;

    return priorityA - priorityB;
  });

  console.log(
    '[QURAN] Récitations Hafs disponibles:',
    result.map(item => ({
      name: item.name,
      nameLatin: item.nameLatin,
      recitationCode: item.recitationCode,
      riwayah: item.riwayahCode,
      style: item.style,
    })),
  );

  if (result.length > 0) {
    recitersCache.set(surahNumber, result);
  }

  return result;
}

// ============================================
// AUDIO D'UNE SOURATE
// ============================================

export async function getRecitationSurahAudioUrl(
  recitationCode: string,
  surahNumber: number,
): Promise<string> {
  if (
    !Number.isInteger(surahNumber) ||
    surahNumber < 1 ||
    surahNumber > 114
  ) {
    throw new Error('Numéro de sourate invalide.');
  }

  if (!recitationCode.trim()) {
    throw new Error('Récitation non sélectionnée.');
  }

  // Le code d'une récitation peut contenir un slash :
  // exemple : mahmoud-husary/r1.
  // Il faut encoder chaque segment sans encoder le slash.
  const safeRecitationCode = recitationCode
    .split('/')
    .map(segment => encodeURIComponent(segment))
    .join('/');

  const url =
    `${MP3QURAN_API}/recitations/` +
    `${safeRecitationCode}/surahs/${surahNumber}`;

  const data =
    await mp3QuranRequest<Mp3QuranAudioResponse>(url);

  const audioUrl =
    data.files?.original?.url ||
    data.files?.mp3_64?.url;

  if (!audioUrl) {
    throw new Error(
      'Audio indisponible pour cette sourate.',
    );
  }

  if (!/^https?:\/\//i.test(audioUrl)) {
    throw new Error('URL audio invalide.');
  }

  return audioUrl;
}
