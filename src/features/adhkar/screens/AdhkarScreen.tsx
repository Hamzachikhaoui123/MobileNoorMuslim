
import React, {
  useCallback,
  useEffect,
  useMemo,
  useState,
} from 'react';

import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';

import {SafeAreaView} from 'react-native-safe-area-context';

import AsyncStorage from '@react-native-async-storage/async-storage';

import {
  ADHKAR_ITEMS,
  ADHKAR_CATEGORIES,
  type AdhkarCategory,
  type DhikrItem,
} from '../data/adhkarData';

import {
  Colors,
  Spacing,
  Radius,
} from '../../../theme';

// ============================================
// STORAGE
// ============================================

const PROGRESS_STORAGE_KEY =
  '@noormuslim/adhkar/progress-v2';

const FAVORITES_STORAGE_KEY =
  '@noormuslim/adhkar/favorites-v2';

// ============================================
// DATE
// ============================================

function getTodayKey(): string {
  const date = new Date();

  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');

  return `${year}-${month}-${day}`;
}

// ============================================
// ARABIC NUMBERS
// ============================================

function toArabicNumber(value: number): string {
  return String(value).replace(
    /\d/g,
    digit => '٠١٢٣٤٥٦٧٨٩'[Number(digit)],
  );
}

// ============================================
// MAIN SCREEN
// ============================================

const AdhkarScreen = () => {
  const [selectedCategory, setSelectedCategory] =
    useState<AdhkarCategory>('morning');

  const [counts, setCounts] =
    useState<Record<string, number>>({});

  const [favorites, setFavorites] =
    useState<string[]>([]);

  const [loading, setLoading] = useState(true);

  const [todayKey] = useState(getTodayKey);

  // ==========================================
  // LOAD LOCAL DATA
  // ==========================================

  useEffect(() => {
    let active = true;

    const loadStorage = async () => {
      try {
        const [progressValue, favoritesValue] =
          await Promise.all([
            AsyncStorage.getItem(PROGRESS_STORAGE_KEY),
            AsyncStorage.getItem(FAVORITES_STORAGE_KEY),
          ]);

        if (!active) {
          return;
        }

        if (progressValue) {
          try {
            const saved = JSON.parse(progressValue) as {
              date: string;
              counts: Record<string, number>;
            };

            if (
              saved.date === todayKey &&
              saved.counts &&
              typeof saved.counts === 'object'
            ) {
              setCounts(saved.counts);
            } else {
              setCounts({});
            }
          } catch {
            setCounts({});
          }
        }

        if (favoritesValue) {
          try {
            const savedFavorites = JSON.parse(
              favoritesValue,
            ) as unknown;

            if (
              Array.isArray(savedFavorites) &&
              savedFavorites.every(
                item => typeof item === 'string',
              )
            ) {
              setFavorites(savedFavorites);
            }
          } catch {
            setFavorites([]);
          }
        }
      } catch (error) {
        console.warn(
          'Adhkar storage error:',
          error,
        );
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    };

    void loadStorage();

    return () => {
      active = false;
    };
  }, [todayKey]);

  // ==========================================
  // SAVE COUNTS
  // ==========================================

  const saveCounts = useCallback(
    async (updated: Record<string, number>) => {
      try {
        await AsyncStorage.setItem(
          PROGRESS_STORAGE_KEY,
          JSON.stringify({
            date: todayKey,
            counts: updated,
          }),
        );
      } catch (error) {
        console.warn(
          'Adhkar progress save error:',
          error,
        );
      }
    },
    [todayKey],
  );

  // ==========================================
  // SAVE FAVORITES
  // ==========================================

  const saveFavorites = async (
    updated: string[],
  ) => {
    try {
      await AsyncStorage.setItem(
        FAVORITES_STORAGE_KEY,
        JSON.stringify(updated),
      );
    } catch (error) {
      console.warn(
        'Adhkar favorites save error:',
        error,
      );
    }
  };

  // ==========================================
  // VISIBLE ADHKAR
  // ==========================================

  const visibleAdhkar = useMemo(() => {
    if (selectedCategory === 'favorites') {
      return ADHKAR_ITEMS.filter(item =>
        favorites.includes(item.id),
      );
    }

    return ADHKAR_ITEMS.filter(
      item => item.category === selectedCategory,
    );
  }, [selectedCategory, favorites]);

  // ==========================================
  // CATEGORY PROGRESS
  // ==========================================

  const completedCount = visibleAdhkar.filter(
    item => (counts[item.id] ?? 0) >= item.repeat,
  ).length;

  const totalCount = visibleAdhkar.length;

  const progress =
    totalCount > 0
      ? completedCount / totalCount
      : 0;

  // ==========================================
  // INCREMENT
  // ==========================================

  const incrementCount = async (
    item: DhikrItem,
  ) => {
    const current = counts[item.id] ?? 0;

    if (current >= item.repeat) {
      return;
    }

    const updated = {
      ...counts,
      [item.id]: current + 1,
    };

    setCounts(updated);

    await saveCounts(updated);
  };

  // ==========================================
  // RESET
  // ==========================================

  const resetCount = async (item: DhikrItem) => {
    const updated = {
      ...counts,
      [item.id]: 0,
    };

    setCounts(updated);

    await saveCounts(updated);
  };

  // ==========================================
  // FAVORITES
  // ==========================================

  const toggleFavorite = async (id: string) => {
    const exists = favorites.includes(id);

    const updated = exists
      ? favorites.filter(item => item !== id)
      : [...favorites, id];

    setFavorites(updated);

    await saveFavorites(updated);
  };

  // ==========================================
  // RESET CURRENT CATEGORY
  // ==========================================

  const resetCategory = async () => {
    const updated = {...counts};

    visibleAdhkar.forEach(item => {
      updated[item.id] = 0;
    });

    setCounts(updated);

    await saveCounts(updated);
  };

  // ==========================================
  // SELECT CATEGORY
  // ==========================================

  const selectedCategoryInfo =
    ADHKAR_CATEGORIES.find(
      item => item.id === selectedCategory,
    );

  // ==========================================
  // RENDER
  // ==========================================

  return (
    <SafeAreaView
      style={styles.safeArea}
      edges={['top']}>

      <ScrollView
        style={styles.container}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}>

        {/* HEADER */}

        <View style={styles.header}>
          <View>
            <Text style={styles.headerTitle}>
              الأذكار
            </Text>

            <Text style={styles.headerSubtitle}>
              وَاذْكُرُوا اللَّهَ كَثِيرًا
            </Text>

            <Text style={styles.headerDescription}>
              أذكار المسلم في يومه وليلته
            </Text>
          </View>

          <View style={styles.headerIcon}>
            <Text style={styles.headerEmoji}>
              🤲
            </Text>
          </View>
        </View>

        {/* PROGRESS */}

        <View style={styles.progressCard}>
          <View style={styles.progressHeader}>
            <View>
              <Text style={styles.progressTitle}>
                تقدّمك اليوم
              </Text>

              <Text style={styles.progressSubtitle}>
                إنجاز الورد الحالي
              </Text>
            </View>

            <Text style={styles.progressPercentage}>
              {Math.round(progress * 100)}٪
            </Text>
          </View>

          <View style={styles.progressTrack}>
            <View
              style={[
                styles.progressFill,
                {
                  width: `${progress * 100}%`,
                },
              ]}
            />
          </View>

          <View style={styles.progressFooter}>
            <Text style={styles.progressCount}>
              {toArabicNumber(completedCount)} من{' '}
              {toArabicNumber(totalCount)}
            </Text>

            <Pressable
              onPress={resetCategory}
              disabled={totalCount === 0}
              style={styles.resetAllButton}>
              <Text style={styles.resetAllText}>
                إعادة الورد
              </Text>
            </Pressable>
          </View>
        </View>

        {/* CATEGORIES */}

        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>
            أقسام الأذكار
          </Text>

          <Text style={styles.sectionSubtitle}>
            اختر القسم
          </Text>
        </View>

        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.categoryList}>

          {ADHKAR_CATEGORIES.map(category => {
            const selected =
              selectedCategory === category.id;

            return (
              <Pressable
                key={category.id}
                onPress={() =>
                  setSelectedCategory(category.id)
                }
                style={[
                  styles.categoryCard,
                  selected && styles.categorySelected,
                ]}>

                <Text style={styles.categoryIcon}>
                  {category.icon}
                </Text>

                <Text
                  style={[
                    styles.categoryTitle,
                    selected &&
                      styles.categorySelectedText,
                  ]}>
                  {category.title}
                </Text>

                <Text
                  style={[
                    styles.categorySubtitle,
                    selected &&
                      styles.categorySelectedText,
                  ]}>
                  {category.subtitle}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>

        {/* SELECTED CATEGORY */}

        <View style={styles.adhkarHeader}>
          <View>
            <Text style={styles.adhkarHeading}>
              {selectedCategoryInfo?.title}
            </Text>

            <Text style={styles.adhkarSubheading}>
              عدد الأذكار: {toArabicNumber(totalCount)}
            </Text>
          </View>

          <Text style={styles.adhkarIcon}>
            {selectedCategoryInfo?.icon}
          </Text>
        </View>

        {/* LOADING */}

        {loading ? (
          <View style={styles.center}>
            <ActivityIndicator
              size="large"
              color={Colors.primary}
            />

            <Text style={styles.loadingText}>
              جارٍ تحميل الأذكار...
            </Text>
          </View>
        ) : visibleAdhkar.length === 0 ? (
          /* EMPTY */

          <View style={styles.emptyCard}>
            <Text style={styles.emptyIcon}>
              ⭐
            </Text>

            <Text style={styles.emptyTitle}>
              لا توجد أذكار هنا
            </Text>

            <Text style={styles.emptyText}>
              أضف الأذكار إلى المفضلة لتظهر في هذا القسم.
            </Text>
          </View>
        ) : (
          /* ADHKAR LIST */

          visibleAdhkar.map(item => {
            const current = counts[item.id] ?? 0;

            const completed =
              current >= item.repeat;

            const isFavorite =
              favorites.includes(item.id);

            return (
              <View
                key={item.id}
                style={[
                  styles.dhikrCard,
                  completed && styles.completedCard,
                ]}>

                {/* TITLE */}

                <View style={styles.cardHeader}>
                  <View style={styles.cardTitleContainer}>
                    <Text style={styles.cardTitle}>
                      {item.title}
                    </Text>

                    <Text style={styles.repeatLabel}>
                      عدد التكرار: {toArabicNumber(item.repeat)}
                    </Text>
                  </View>

                  <Pressable
                    onPress={() =>
                      toggleFavorite(item.id)
                    }
                    style={styles.favoriteButton}
                    accessibilityRole="button"
                    accessibilityLabel={
                      isFavorite
                        ? 'إزالة من المفضلة'
                        : 'إضافة إلى المفضلة'
                    }>
                    <Text
                      style={[
                        styles.favoriteIcon,
                        isFavorite &&
                          styles.favoriteActive,
                      ]}>
                      {isFavorite ? '★' : '☆'}
                    </Text>
                  </Pressable>
                </View>

                {/* ARABIC TEXT */}

                <Text style={styles.arabicText}>
                  {item.arabic}
                </Text>

                {/* NOTE */}

                {item.note ? (
                  <View style={styles.noteContainer}>
                    <Text style={styles.noteText}>
                      {item.note}
                    </Text>
                  </View>
                ) : null}

                {/* REFERENCE */}

                <View style={styles.referenceContainer}>
                  <Text style={styles.reference}>
                    المصدر: {item.reference}
                  </Text>
                </View>

                {/* COUNTER */}

                <View style={styles.counterContainer}>
                  <Pressable
                    onPress={() => incrementCount(item)}
                    disabled={completed}
                    style={[
                      styles.counterButton,
                      completed &&
                        styles.counterCompleted,
                    ]}
                    accessibilityRole="button"
                    accessibilityLabel="تسجيل تكرار">

                    <Text style={styles.counterButtonTitle}>
                      {completed
                        ? 'تم الذكر'
                        : 'اضغط للتكرار'}
                    </Text>

                    <Text style={styles.counterValue}>
                      {toArabicNumber(current)}

                      <Text style={styles.counterSlash}>
                        {' / '}
                        {toArabicNumber(item.repeat)}
                      </Text>
                    </Text>

                    {!completed ? (
                      <Text style={styles.counterHint}>
                        + اضغط هنا
                      </Text>
                    ) : (
                      <Text style={styles.completedText}>
                        ✓
                      </Text>
                    )}
                  </Pressable>

                  <Pressable
                    onPress={() => resetCount(item)}
                    style={styles.resetButton}
                    accessibilityRole="button"
                    accessibilityLabel="إعادة العداد">
                    <Text style={styles.resetIcon}>
                      ↻
                    </Text>
                  </Pressable>
                </View>
              </View>
            );
          })
        )}

        {/* FOOTER */}

        <View style={styles.footerCard}>
          <Text style={styles.footerArabic}>
            أَلَا بِذِكْرِ اللَّهِ تَطْمَئِنُّ الْقُلُوبُ
          </Text>

          <Text style={styles.footerReference}>
            سورة الرعد • ٢٨
          </Text>
        </View>

        <Text style={styles.footer}>
          نور المسلم
        </Text>

      </ScrollView>
    </SafeAreaView>
  );
};

export default AdhkarScreen;

// ============================================
// STYLES
// ============================================

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: Colors.background,
  },

  container: {
    flex: 1,
  },

  content: {
    padding: Spacing.md,
    paddingBottom: 35,
  },

  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: Spacing.lg,
  },

  headerTitle: {
    fontSize: 29,
    fontWeight: '800',
    color: Colors.primaryDark,
  },

  headerSubtitle: {
    fontSize: 17,
    fontWeight: '700',
    color: Colors.primary,
    marginTop: 5,
    textAlign: 'right',
  },

  headerDescription: {
    fontSize: 12,
    color: Colors.textSecondary,
    marginTop: 5,
  },

  headerIcon: {
    width: 58,
    height: 58,
    borderRadius: Radius.lg,
    backgroundColor: Colors.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
  },

  headerEmoji: {
    fontSize: 30,
  },

  progressCard: {
    backgroundColor: Colors.primaryDark,
    borderRadius: Radius.xl,
    padding: Spacing.lg,
    marginBottom: Spacing.lg,
  },

  progressHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },

  progressTitle: {
    fontSize: 19,
    color: Colors.white,
    fontWeight: '800',
  },

  progressSubtitle: {
    fontSize: 11,
    color: '#D6E7DA',
    marginTop: 4,
  },

  progressPercentage: {
    fontSize: 25,
    fontWeight: '800',
    color: '#E8D19B',
  },

  progressTrack: {
    height: 7,
    backgroundColor: 'rgba(255,255,255,0.18)',
    borderRadius: 5,
    marginTop: Spacing.lg,
    overflow: 'hidden',
  },

  progressFill: {
    height: 7,
    backgroundColor: '#E8D19B',
    borderRadius: 5,
  },

  progressFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 9,
  },

  progressCount: {
    color: '#D6E7DA',
    fontSize: 12,
  },

  resetAllButton: {
    paddingHorizontal: 9,
    paddingVertical: 6,
    borderRadius: 8,
    backgroundColor: 'rgba(255,255,255,0.14)',
  },

  resetAllText: {
    color: '#FFFFFF',
    fontSize: 11,
    fontWeight: '700',
  },

  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: Spacing.md,
  },

  sectionTitle: {
    color: Colors.text,
    fontSize: 19,
    fontWeight: '800',
  },

  sectionSubtitle: {
    color: Colors.textSecondary,
    fontSize: 12,
  },

  categoryList: {
    paddingBottom: Spacing.md,
    gap: 10,
  },

  categoryCard: {
    width: 120,
    minHeight: 112,
    padding: 10,
    borderRadius: Radius.lg,
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },

  categorySelected: {
    backgroundColor: Colors.primary,
    borderColor: Colors.primary,
  },

  categoryIcon: {
    fontSize: 25,
    marginBottom: 8,
  },

  categoryTitle: {
    fontSize: 13,
    fontWeight: '800',
    color: Colors.primaryDark,
    textAlign: 'center',
  },

  categorySubtitle: {
    fontSize: 10,
    color: Colors.textSecondary,
    marginTop: 5,
    textAlign: 'center',
  },

  categorySelectedText: {
    color: Colors.white,
  },

  adhkarHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: Spacing.sm,
    marginBottom: Spacing.md,
  },

  adhkarHeading: {
    color: Colors.primaryDark,
    fontSize: 21,
    fontWeight: '800',
  },

  adhkarSubheading: {
    color: Colors.textSecondary,
    fontSize: 12,
    marginTop: 3,
  },

  adhkarIcon: {
    fontSize: 27,
  },

  dhikrCard: {
    backgroundColor: Colors.surface,
    borderRadius: Radius.xl,
    padding: Spacing.md,
    marginBottom: Spacing.md,
    borderWidth: 1,
    borderColor: Colors.border,
  },

  completedCard: {
    borderColor: Colors.primary,
    borderWidth: 1.5,
  },

  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },

  cardTitleContainer: {
    flex: 1,
  },

  cardTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: Colors.primaryDark,
    textAlign: 'right',
  },

  repeatLabel: {
    fontSize: 11,
    color: Colors.primary,
    marginTop: 5,
    textAlign: 'right',
  },

  favoriteButton: {
    width: 39,
    height: 39,
    borderRadius: 12,
    backgroundColor: Colors.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
  },

  favoriteIcon: {
    fontSize: 25,
    color: Colors.textSecondary,
  },

  favoriteActive: {
    color: '#C99A34',
  },

  arabicText: {
    fontSize: 24,
    lineHeight: 47,
    color: Colors.text,
    textAlign: 'right',
    writingDirection: 'rtl',
    marginTop: Spacing.md,
    marginBottom: Spacing.md,
    fontFamily: 'serif',
  },

  noteContainer: {
    backgroundColor: Colors.primaryLight,
    borderRadius: Radius.md,
    padding: Spacing.sm,
    marginBottom: Spacing.sm,
  },

  noteText: {
    fontSize: 12,
    lineHeight: 22,
    color: Colors.primaryDark,
    textAlign: 'right',
    writingDirection: 'rtl',
  },

  referenceContainer: {
    marginTop: Spacing.sm,
    paddingTop: Spacing.sm,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: Colors.border,
  },

  reference: {
    fontSize: 11,
    color: Colors.primary,
    textAlign: 'right',
    fontWeight: '600',
  },

  counterContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: Spacing.md,
    gap: 10,
  },

  counterButton: {
    flex: 1,
    minHeight: 83,
    borderRadius: Radius.lg,
    backgroundColor: Colors.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
    padding: Spacing.sm,
  },

  counterCompleted: {
    backgroundColor: '#DCEBDD',
  },

  counterButtonTitle: {
    color: Colors.primaryDark,
    fontSize: 13,
    fontWeight: '800',
  },

  counterValue: {
    color: Colors.primary,
    fontSize: 25,
    fontWeight: '800',
    marginTop: 4,
  },

  counterSlash: {
    color: Colors.textSecondary,
    fontSize: 15,
    fontWeight: '500',
  },

  counterHint: {
    color: Colors.textSecondary,
    fontSize: 10,
    marginTop: 3,
  },

  completedText: {
    color: Colors.primary,
    fontSize: 19,
    marginTop: 3,
  },

  resetButton: {
    width: 47,
    height: 47,
    borderRadius: Radius.md,
    backgroundColor: Colors.background,
    borderWidth: 1,
    borderColor: Colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },

  resetIcon: {
    color: Colors.primary,
    fontSize: 25,
  },

  center: {
    padding: 35,
    alignItems: 'center',
  },

  loadingText: {
    color: Colors.textSecondary,
    marginTop: 12,
  },

  emptyCard: {
    backgroundColor: Colors.surface,
    borderRadius: Radius.lg,
    padding: 30,
    alignItems: 'center',
  },

  emptyIcon: {
    fontSize: 35,
  },

  emptyTitle: {
    color: Colors.primaryDark,
    fontSize: 18,
    fontWeight: '800',
    marginTop: 12,
  },

  emptyText: {
    color: Colors.textSecondary,
    textAlign: 'center',
    fontSize: 13,
    lineHeight: 22,
    marginTop: 8,
  },

  footerCard: {
    backgroundColor: Colors.primaryLight,
    borderRadius: Radius.xl,
    padding: Spacing.lg,
    alignItems: 'center',
    marginTop: Spacing.md,
  },

  footerArabic: {
    color: Colors.primaryDark,
    fontSize: 22,
    lineHeight: 40,
    textAlign: 'center',
    writingDirection: 'rtl',
  },

  footerReference: {
    color: Colors.primary,
    fontSize: 11,
    marginTop: 8,
  },

  footer: {
    textAlign: 'center',
    color: Colors.textSecondary,
    fontSize: 12,
    marginTop: Spacing.lg,
  },
});
