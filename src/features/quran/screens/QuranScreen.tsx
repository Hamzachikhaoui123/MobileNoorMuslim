import React, {useCallback, useEffect, useMemo, useRef, useState} from 'react';
import {
  ActivityIndicator,
  FlatList,
  Pressable,
  RefreshControl,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import {SafeAreaView} from 'react-native-safe-area-context';
import {useFocusEffect} from '@react-navigation/native';
import type {NativeStackScreenProps} from '@react-navigation/native-stack';
import SurahRow from '../components/SurahRow';
import {getSurahs, searchAyahs} from '../services/quranApi';
import {cacheSurahs, getCachedSurahs, getLastRead} from '../services/quranStorage';
import type {QuranLastRead, QuranSearchMatch, SurahSummary} from '../types/quran';
import {normalizeArabicSearch, toArabicDigits} from '../utils/arabic';
import QuranTheme from '../theme/quranTheme';
import type {QuranStackParamList} from '../navigation/QuranNavigator';

type Props = NativeStackScreenProps<QuranStackParamList, 'QuranHome'>;

export default function QuranScreen({navigation}: Props) {
  const [surahs, setSurahs] = useState<SurahSummary[]>([]);
  const [lastRead, setLastRead] = useState<QuranLastRead | null>(null);
  const [query, setQuery] = useState('');
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [verseResults, setVerseResults] = useState<QuranSearchMatch[]>([]);
  const [searchingVerses, setSearchingVerses] = useState(false);
  const [verseSearchError, setVerseSearchError] = useState('');
  const [error, setError] = useState('');
  const hasSurahsRef = useRef(false);

  const loadSurahs = useCallback(async (forceRefresh = false) => {
    setError('');

    if (!forceRefresh) {
      try {
        const cached = await getCachedSurahs();
        if (cached?.length) {
          setSurahs(cached);
          hasSurahsRef.current = true;
          setLoading(false);
        }
      } catch {
        // Continue to the network source if local cache cannot be read.
      }
    }

    try {
      const remoteSurahs = await getSurahs();
      setSurahs(remoteSurahs);
      hasSurahsRef.current = true;
      await cacheSurahs(remoteSurahs);
    } catch (loadError) {
      if (!hasSurahsRef.current) {
        setError(
          loadError instanceof Error
            ? loadError.message
            : 'تعذر تحميل قائمة السور.',
        );
      }
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    void loadSurahs();
  }, [loadSurahs]);

  useFocusEffect(
    useCallback(() => {
      let active = true;
      getLastRead()
        .then(value => {
          if (active) setLastRead(value);
        })
        .catch(() => {
          if (active) setLastRead(null);
        });
      return () => {
        active = false;
      };
    }, []),
  );

  const filteredSurahs = useMemo(() => {
    const normalizedQuery = normalizeArabicSearch(query);
    if (!normalizedQuery) {
      return surahs;
    }

    return surahs.filter(surah => {
      const arabicName = normalizeArabicSearch(surah.name);
      const latinName = surah.englishName.toLowerCase();
      return (
        arabicName.includes(normalizedQuery) ||
        latinName.includes(normalizedQuery) ||
        String(surah.number).includes(normalizedQuery)
      );
    });
  }, [query, surahs]);

  const lastReadSurah = lastRead
    ? surahs.find(surah => surah.number === lastRead.surahNumber)
    : undefined;

  const openSurah = (surah: SurahSummary) => {
    navigation.navigate('QuranReader', {surahNumber: surah.number});
  };

  const runVerseSearch = async () => {
    const term = query.trim();
    if (term.length < 2) {
      setVerseResults([]);
      setVerseSearchError('اكتب كلمتين أو أكثر للبحث في الآيات.');
      return;
    }

    setSearchingVerses(true);
    setVerseSearchError('');
    try {
      const results = await searchAyahs(term);
      setVerseResults(results.slice(0, 20));
      if (results.length === 0) {
        setVerseSearchError('لم يتم العثور على آيات مطابقة.');
      }
    } catch (searchError) {
      setVerseSearchError(
        searchError instanceof Error
          ? searchError.message
          : 'تعذر البحث في الآيات حالياً.',
      );
      setVerseResults([]);
    } finally {
      setSearchingVerses(false);
    }
  };

  const onRefresh = () => {
    setRefreshing(true);
    void loadSurahs(true);
  };

  const listHeader = (
    <View>
      <View style={styles.topHeader}>
        <View>
          <Text style={styles.eyebrow}>نُورٌ لِقَلْبِكَ</Text>
          <Text style={styles.pageTitle}>القرآن الكريم</Text>
          <Text style={styles.description}>اقرأ كتاب الله واستمع إلى تلاوته</Text>
        </View>
        <View style={styles.headerIcon}>
          <Text style={styles.headerIconText}>۞</Text>
        </View>
      </View>

<Pressable
  onPress={() => navigation.navigate('WarshMushaf')}
  style={({pressed}) => [
    styles.warshCard,
    pressed && styles.pressed,
  ]}>

  <View style={styles.warshIcon}>
    <Text style={styles.warshIconText}>۞</Text>
  </View>

  <View style={styles.warshInfo}>
    <Text style={styles.warshTitle}>
      مصحف ورش عن نافع
    </Text>

    <Text style={styles.warshSubtitle}>
      رواية ورش • قراءة المصحف الشريف
    </Text>
  </View>

  <Text style={styles.warshArrow}>‹</Text>
</Pressable>

      <View style={styles.searchContainer}>
        <Text style={styles.searchIcon}>⌕</Text>
   <TextInput
  value={query}
  onChangeText={value => {
    setQuery(value);
    setVerseResults([]);
    setVerseSearchError('');
  }}
  placeholder="ابحث عن اسم السورة..."
  placeholderTextColor={QuranTheme.colors.muted}
  style={styles.searchInput}
  textAlign="right"
  returnKeyType="search"
  onSubmitEditing={() => void runVerseSearch()}
  clearButtonMode="while-editing"
  accessibilityLabel="البحث عن سورة"
/>
      </View>

      {query.trim().length > 0 ? (
        <Pressable
          onPress={() => void runVerseSearch()}
          disabled={searchingVerses}
          style={styles.verseSearchButton}>
          {searchingVerses ? (
            <ActivityIndicator size="small" color="#FFFFFF" />
          ) : (
            <Text style={styles.verseSearchButtonText}>بحث في نص الآيات</Text>
          )}
        </Pressable>
      ) : null}

      {verseSearchError ? <Text style={styles.verseSearchError}>{verseSearchError}</Text> : null}

      {verseResults.length > 0 ? (
        <View style={styles.verseResultsContainer}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionCount}>أول {toArabicDigits(verseResults.length)} نتيجة</Text>
            <Text style={styles.sectionTitle}>نتائج البحث في الآيات</Text>
          </View>
          {verseResults.map(match => (
            <Pressable
              key={match.number}
              onPress={() => navigation.navigate('QuranReader', {
                surahNumber: match.surah.number,
                initialAyah: match.numberInSurah,
              })}
              style={styles.verseResultCard}>
              <Text style={styles.verseResultMeta}>
                {match.surah.name}  •  الآية {toArabicDigits(match.numberInSurah)}
              </Text>
              <Text style={styles.verseResultText}>{match.text}</Text>
            </Pressable>
          ))}
        </View>
      ) : null}

      {lastRead && lastReadSurah ? (
        <Pressable
          onPress={() => navigation.navigate('QuranReader', {
            surahNumber: lastReadSurah.number,
            initialAyah: lastRead.ayahNumber,
          })}
          style={({pressed}) => [styles.lastReadCard, pressed && styles.pressed]}>
          <View style={styles.lastReadIcon}>
            <Text style={styles.lastReadIconText}>◉</Text>
          </View>
          <View style={styles.lastReadInfo}>
            <Text style={styles.lastReadCaption}>متابعة القراءة</Text>
            <Text style={styles.lastReadName}>{lastReadSurah.name}</Text>
            <Text style={styles.lastReadAyah}>
              الآية {toArabicDigits(lastRead.ayahNumber)}
            </Text>
          </View>
          <Text style={styles.continueIcon}>‹</Text>
        </Pressable>
      ) : null}

      <View style={styles.actionsRow}>
        <Pressable
          onPress={() => navigation.navigate('QuranBookmarks')}
          style={styles.bookmarksAction}>
          <Text style={styles.bookmarksActionText}>☆  الآيات المحفوظة</Text>
        </Pressable>
      </View>

      <View style={styles.sectionHeader}>
        <Text style={styles.sectionCount}>{toArabicDigits(filteredSurahs.length)} سورة</Text>
        <Text style={styles.sectionTitle}>فهرس السور</Text>
      </View>
    </View>
  );

  return (
    <SafeAreaView edges={['top']} style={styles.safeArea}>
      <FlatList
        data={filteredSurahs}
        keyExtractor={item => String(item.number)}
        renderItem={({item}) => <SurahRow surah={item} onPress={openSurah} />}
        ListHeaderComponent={listHeader}
        ListEmptyComponent={
          loading ? null : (
            <View style={styles.emptyContainer}>
              <Text style={styles.emptyText}>لا توجد سورة بهذا الاسم</Text>
            </View>
          )
        }
        ListFooterComponent={<View style={styles.listFooter} />}
        contentContainerStyle={styles.listContent}
        keyboardShouldPersistTaps="handled"
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={QuranTheme.colors.primary} />
        }
      />

      {loading && surahs.length === 0 ? (
        <View style={styles.loadingOverlay}>
          <ActivityIndicator size="large" color={QuranTheme.colors.primary} />
          <Text style={styles.loadingText}>جارٍ تحميل فهرس السور...</Text>
        </View>
      ) : null}

      {error && surahs.length === 0 ? (
        <View style={styles.errorOverlay}>
          <Text style={styles.errorText}>{error}</Text>
          <Pressable onPress={() => void loadSurahs(true)} style={styles.retryButton}>
            <Text style={styles.retryText}>إعادة المحاولة</Text>
          </Pressable>
        </View>
      ) : null}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: QuranTheme.colors.background,
  },
  listContent: {
    paddingHorizontal: 16,
    paddingTop: 8,
  },
  topHeader: {
    flexDirection: 'row-reverse',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: 13,
    paddingBottom: 18,
  },
  eyebrow: {
    color: QuranTheme.colors.gold,
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 1,
    textAlign: 'right',
  },
  pageTitle: {
    color: QuranTheme.colors.text,
    fontSize: 29,
    fontWeight: '800',
    textAlign: 'right',
    marginTop: 5,
  },
  description: {
    color: QuranTheme.colors.muted,
    fontSize: 13,
    textAlign: 'right',
    marginTop: 5,
  },
  headerIcon: {
    width: 58,
    height: 58,
    borderRadius: 19,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: QuranTheme.colors.primarySoft,
    borderWidth: 1,
    borderColor: '#D8E8DD',
  },
  headerIconText: {
    color: QuranTheme.colors.primary,
    fontSize: 36,
  },
  searchContainer: {
    minHeight: 52,
    borderWidth: 1,
    borderColor: QuranTheme.colors.border,
    borderRadius: 15,
    backgroundColor: QuranTheme.colors.surface,
    flexDirection: 'row-reverse',
    alignItems: 'center',
    paddingHorizontal: 14,
    marginBottom: 16,
  },
  searchIcon: {
    color: QuranTheme.colors.primary,
    fontSize: 27,
    marginLeft: 8,
  },
  searchInput: {
    flex: 1,
    color: QuranTheme.colors.text,
    paddingVertical: 10,
    fontSize: 14,
  },
  verseSearchButton: {
    alignSelf: 'flex-end',
    minWidth: 135,
    backgroundColor: QuranTheme.colors.primary,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 10,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: -5,
    marginBottom: 13,
  },
  verseSearchButtonText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '700',
  },
  verseSearchError: {
    color: QuranTheme.colors.muted,
    textAlign: 'right',
    fontSize: 12,
    marginBottom: 12,
  },
  verseResultsContainer: {
    marginBottom: 18,
  },
  verseResultCard: {
    padding: 14,
    borderRadius: 16,
    backgroundColor: QuranTheme.colors.surface,
    borderWidth: 1,
    borderColor: QuranTheme.colors.border,
    marginBottom: 8,
  },
  verseResultMeta: {
    color: QuranTheme.colors.primary,
    fontSize: 12,
    fontWeight: '700',
    textAlign: 'right',
    marginBottom: 8,
  },
  verseResultText: {
    color: QuranTheme.colors.text,
    fontSize: 21,
    lineHeight: 39,
    textAlign: 'right',
    writingDirection: 'rtl',
    fontFamily: 'serif',
  },
  lastReadCard: {
    minHeight: 88,
    padding: 14,
    borderRadius: 18,
    backgroundColor: QuranTheme.colors.primaryDark,
    flexDirection: 'row-reverse',
    alignItems: 'center',
    marginBottom: 22,
  },
  pressed: {
    opacity: 0.78,
  },
  lastReadIcon: {
    width: 44,
    height: 44,
    borderRadius: 14,
    backgroundColor: 'rgba(255,255,255,0.15)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  lastReadIconText: {
    color: '#FFFFFF',
    fontSize: 22,
  },
  lastReadInfo: {
    flex: 1,
    alignItems: 'flex-end',
    marginHorizontal: 12,
  },
  lastReadCaption: {
    color: '#C9DCCF',
    fontSize: 11,
  },
  lastReadName: {
    color: '#FFFFFF',
    fontSize: 18,
    fontWeight: '700',
    marginTop: 3,
  },
  lastReadAyah: {
    color: '#D7E8DE',
    fontSize: 11,
    marginTop: 3,
  },
  continueIcon: {
    color: '#FFFFFF',
    fontSize: 30,
  },
  actionsRow: {
    alignItems: 'flex-end',
    marginBottom: 16,
  },
  bookmarksAction: {
    borderRadius: 12,
    paddingHorizontal: 13,
    paddingVertical: 9,
    backgroundColor: QuranTheme.colors.primarySoft,
  },
  bookmarksActionText: {
    color: QuranTheme.colors.primary,
    fontSize: 12,
    fontWeight: '700',
  },
  sectionHeader: {
    flexDirection: 'row-reverse',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  sectionTitle: {
    color: QuranTheme.colors.text,
    fontSize: 19,
    fontWeight: '800',
  },
  sectionCount: {
    color: QuranTheme.colors.muted,
    fontSize: 12,
  },
  emptyContainer: {
    paddingVertical: 34,
    alignItems: 'center',
  },
  emptyText: {
    color: QuranTheme.colors.muted,
    fontSize: 14,
  },
  listFooter: {
    height: 24,
  },
  loadingOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: QuranTheme.colors.background,
    alignItems: 'center',
    justifyContent: 'center',
  },
  loadingText: {
    color: QuranTheme.colors.muted,
    marginTop: 12,
    fontSize: 13,
  },
  errorOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: QuranTheme.colors.background,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
  },
  errorText: {
    color: QuranTheme.colors.error,
    textAlign: 'center',
    lineHeight: 23,
  },
  retryButton: {
    backgroundColor: QuranTheme.colors.primary,
    borderRadius: 12,
    paddingHorizontal: 20,
    paddingVertical: 11,
    marginTop: 14,
  },
  retryText: {
    color: '#FFFFFF',
    fontWeight: '700',
  },
  warshCard: {
  flexDirection: 'row-reverse',
  alignItems: 'center',
  backgroundColor: '#EAF3EC',
  borderWidth: 1,
  borderColor: '#C9DDCE',
  borderRadius: 17,
  padding: 15,
  marginBottom: 22,
},
warshIcon: {
  width: 48,
  height: 48,
  borderRadius: 14,
  backgroundColor: '#D5E9DA',
  alignItems: 'center',
  justifyContent: 'center',
},
warshIconText: {
  color: '#176B45',
  fontSize: 29,
},
warshInfo: {
  flex: 1,
  alignItems: 'flex-end',
  marginHorizontal: 12,
},
warshTitle: {
  color: '#174F35',
  fontSize: 17,
  fontWeight: '800',
},
warshSubtitle: {
  color: '#66816E',
  fontSize: 11,
  marginTop: 5,
},
warshArrow: {
  color: '#176B45',
  fontSize: 25,
},
});
