
import React, {
  useCallback,
  useEffect,
  useRef,
  useState,
} from 'react';

import {
  ActivityIndicator,
  FlatList,
  Pressable,
  StyleSheet,
  Text,
  View,
  type ViewToken,
} from 'react-native';

import {SafeAreaView} from 'react-native-safe-area-context';

import type {NativeStackScreenProps} from '@react-navigation/native-stack';

import AyahCard from '../components/AyahCard';
import QuranAudioPlayer from '../components/QuranAudioPlayer';

import {
  getBasmalaText,
  getSurah,
} from '../services/quranApi';

import {
  getBookmarks,
  saveLastRead,
  toggleBookmark,
} from '../services/quranStorage';

import type {
  QuranAyah,
  QuranBookmark,
  SurahDetail,
} from '../types/quran';

import {
  getRevelationLabel,
  toArabicDigits,
} from '../utils/arabic';

import QuranTheme from '../theme/quranTheme';

import type {
  QuranStackParamList,
} from '../navigation/QuranNavigator';

type Props = NativeStackScreenProps<
  QuranStackParamList,
  'QuranReader'
>;

export default function SurahReaderScreen({
  route,
  navigation,
}: Props) {
  const {surahNumber, initialAyah} = route.params;

  const listRef = useRef<FlatList<QuranAyah>>(null);

  const initialJumpDone = useRef(false);

  const [surah, setSurah] =
    useState<SurahDetail | null>(null);

  const [bookmarks, setBookmarks] =
    useState<QuranBookmark[]>([]);

  const [basmalaText, setBasmalaText] =
    useState('');

  const [loading, setLoading] = useState(true);

  const [error, setError] = useState('');

  // ============================================
  // CHARGER LA SOURATE
  // ============================================

  useEffect(() => {
    let active = true;

    async function load() {
      setLoading(true);
      setError('');

      try {
        const [
          loadedSurah,
          savedBookmarks,
          basmala,
        ] = await Promise.all([
          getSurah(surahNumber),

          getBookmarks().catch(
            () => [] as QuranBookmark[],
          ),

          surahNumber !== 1 && surahNumber !== 9
            ? getBasmalaText().catch(() => '')
            : Promise.resolve(''),
        ]);

        if (!active) {
          return;
        }

        setSurah(loadedSurah);
        setBookmarks(savedBookmarks);
        setBasmalaText(basmala);

        await saveLastRead({
          surahNumber,
          ayahNumber: Math.min(
            Math.max(initialAyah ?? 1, 1),
            loadedSurah.numberOfAyahs,
          ),
          updatedAt: new Date().toISOString(),
        }).catch(() => {
          // La lecture reste disponible si le stockage échoue.
        });
      } catch (loadError) {
        if (active) {
          setError(
            loadError instanceof Error
              ? loadError.message
              : 'تعذر تحميل السورة.',
          );
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    void load();

    return () => {
      active = false;
    };
  }, [surahNumber, initialAyah]);

  // ============================================
  // FAVORIS
  // ============================================

  const handleToggleBookmark = useCallback(
    async (ayah: QuranAyah) => {
      if (!surah) {
        return;
      }

      const bookmark: QuranBookmark = {
        surahNumber: surah.number,
        surahName: surah.name,
        ayahNumber: ayah.numberInSurah,
        ayahGlobalNumber: ayah.number,
        ayahText: ayah.text,
        savedAt: new Date().toISOString(),
      };

      try {
        const updated = await toggleBookmark(bookmark);
        setBookmarks(updated);
      } catch {
        // Le verset reste disponible si le stockage échoue.
      }
    },
    [surah],
  );

  const isBookmarked = (ayahNumber: number) =>
    bookmarks.some(
      item => item.ayahGlobalNumber === ayahNumber,
    );

  // ============================================
  // SAUVEGARDER LE DERNIER VERSET VISIBLE
  // ============================================

  const viewabilityConfig = useRef({
    itemVisiblePercentThreshold: 55,
  }).current;

  const onViewableItemsChanged = useRef(
    ({
      viewableItems,
    }: {
      viewableItems: Array<ViewToken>;
    }) => {
      const firstVisible = viewableItems.find(
        token => token.isViewable,
      );

      const ayah =
        firstVisible?.item as QuranAyah | undefined;

      if (ayah) {
        void saveLastRead({
          surahNumber,
          ayahNumber: ayah.numberInSurah,
          updatedAt: new Date().toISOString(),
        }).catch(() => {
          // Ne pas interrompre le défilement.
        });
      }
    },
  ).current;

  // ============================================
  // ALLER AU VERSET DEMANDÉ
  // ============================================

  useEffect(() => {
    if (
      !surah ||
      !initialAyah ||
      initialAyah <= 1 ||
      initialJumpDone.current
    ) {
      return;
    }

    const timer = setTimeout(() => {
      listRef.current?.scrollToIndex({
        index: Math.min(
          initialAyah - 1,
          surah.ayahs.length - 1,
        ),
        animated: false,
        viewPosition: 0.12,
      });

      initialJumpDone.current = true;
    }, 250);

    return () => clearTimeout(timer);
  }, [initialAyah, surah]);

  // ============================================
  // EN-TÊTE DE LA SOURATE
  // ============================================

  const listHeader = surah ? (
    <View>
      <View style={styles.readerTopBar}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="العودة إلى فهرس السور"
          onPress={() => navigation.goBack()}
          style={styles.backButton}>
          <Text style={styles.backIcon}>›</Text>
        </Pressable>

        <Text style={styles.readerTopTitle}>
          القرآن الكريم
        </Text>

        <View style={styles.topBarSpacer} />
      </View>

      <View style={styles.surahHeader}>
        <Text style={styles.surahNumber}>
          سورة {toArabicDigits(surah.number)}
        </Text>

        <Text style={styles.surahName}>
          {surah.name}
        </Text>

        <Text style={styles.surahMeta}>
          {getRevelationLabel(surah.revelationType)}
          {'  •  '}
          {toArabicDigits(surah.numberOfAyahs)}
          {' آيات'}
        </Text>
      </View>

      {/* Lecteur audio avec choix du réciteur */}
      <QuranAudioPlayer
        surahNumber={surah.number}
        surahName={surah.name}
      />

      {surah.number !== 1 &&
      surah.number !== 9 &&
      basmalaText ? (
        <View style={styles.basmalaContainer}>
          <Text style={styles.basmala}>
            {basmalaText}
          </Text>
        </View>
      ) : null}
    </View>
  ) : null;

  // ============================================
  // ÉTAT CHARGEMENT
  // ============================================

  if (loading) {
    return (
      <SafeAreaView
        edges={['top']}
        style={styles.centered}>
        <ActivityIndicator
          size="large"
          color={QuranTheme.colors.primary}
        />

        <Text style={styles.loadingText}>
          جارٍ تحميل السورة...
        </Text>
      </SafeAreaView>
    );
  }

  // ============================================
  // ÉTAT ERREUR
  // ============================================

  if (error || !surah) {
    return (
      <SafeAreaView
        edges={['top']}
        style={styles.centered}>
        <Text style={styles.errorText}>
          {error || 'السورة غير متاحة حالياً.'}
        </Text>

        <Pressable
          onPress={() => navigation.goBack()}
          style={styles.retryButton}>
          <Text style={styles.retryText}>
            العودة إلى الفهرس
          </Text>
        </Pressable>
      </SafeAreaView>
    );
  }

  // ============================================
  // LECTEUR CORAN
  // ============================================

  return (
    <SafeAreaView
      edges={['top']}
      style={styles.safeArea}>
      <FlatList
        ref={listRef}
        data={surah.ayahs}
        keyExtractor={item => String(item.number)}
        renderItem={({item}) => (
          <AyahCard
            ayah={item}
            isBookmarked={isBookmarked(item.number)}
            onToggleBookmark={handleToggleBookmark}
          />
        )}
        ListHeaderComponent={listHeader}
        ListFooterComponent={
          <View style={styles.listFooter} />
        }
        contentContainerStyle={styles.listContent}
        initialNumToRender={10}
        maxToRenderPerBatch={10}
        windowSize={7}
        removeClippedSubviews
        viewabilityConfig={viewabilityConfig}
        onViewableItemsChanged={
          onViewableItemsChanged
        }
        onScrollToIndexFailed={info => {
          listRef.current?.scrollToOffset({
            offset:
              info.averageItemLength * info.index,
            animated: false,
          });
        }}
      />
    </SafeAreaView>
  );
}

// ============================================
// STYLES
// ============================================

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: QuranTheme.colors.background,
  },

  centered: {
    flex: 1,
    backgroundColor: QuranTheme.colors.background,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },

  loadingText: {
    color: QuranTheme.colors.muted,
    marginTop: 12,
    fontSize: 13,
  },

  errorText: {
    color: QuranTheme.colors.error,
    textAlign: 'center',
    lineHeight: 23,
  },

  retryButton: {
    marginTop: 16,
    paddingHorizontal: 18,
    paddingVertical: 11,
    borderRadius: 12,
    backgroundColor: QuranTheme.colors.primary,
  },

  retryText: {
    color: '#FFFFFF',
    fontWeight: '700',
  },

  listContent: {
    paddingTop: 5,
  },

  readerTopBar: {
    paddingHorizontal: 16,
    minHeight: 52,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },

  backButton: {
    width: 40,
    height: 40,
    borderRadius: 13,
    backgroundColor: QuranTheme.colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: QuranTheme.colors.border,
  },

  backIcon: {
    color: QuranTheme.colors.primary,
    fontSize: 30,
    lineHeight: 32,
  },

  readerTopTitle: {
    color: QuranTheme.colors.text,
    fontSize: 15,
    fontWeight: '700',
  },

  topBarSpacer: {
    width: 40,
  },

  surahHeader: {
    marginHorizontal: 14,
    marginTop: 10,
    paddingVertical: 20,
    paddingHorizontal: 15,
    borderRadius: 20,
    backgroundColor: QuranTheme.colors.primarySoft,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#D8E8DD',
  },

  surahNumber: {
    color: QuranTheme.colors.primary,
    fontSize: 12,
    fontWeight: '700',
  },

  surahName: {
    color: QuranTheme.colors.primaryDark,
    fontSize: 28,
    fontWeight: '800',
    marginTop: 7,
    textAlign: 'center',
  },

  surahMeta: {
    color: QuranTheme.colors.muted,
    fontSize: 12,
    marginTop: 7,
  },

  basmalaContainer: {
    marginHorizontal: 14,
    marginTop: 10,
    marginBottom: 14,
    paddingVertical: 15,
    alignItems: 'center',
    backgroundColor: QuranTheme.colors.surface,
    borderRadius: 17,
    borderWidth: 1,
    borderColor: QuranTheme.colors.border,
  },

  basmala: {
    color: QuranTheme.colors.primaryDark,
    fontSize: 25,
    lineHeight: 44,
    textAlign: 'center',
    writingDirection: 'rtl',
    fontFamily: 'serif',
  },

  listFooter: {
    height: 24,
  },
});
