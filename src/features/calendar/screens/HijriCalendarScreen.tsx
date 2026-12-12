
import React, {
  useEffect,
  useMemo,
  useRef,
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
  getCurrentHijriDate,
  getHijriMonth,
  getCalendarWeekdayIndex,
  HIJRI_MONTHS_AR,
  type HijriDateInfo,
  type HijriCalendarDay,
} from '../services/hijriCalendarService';

import {
  Colors,
  Spacing,
  Radius,
} from '../../../theme';

// ============================================
// STORAGE
// ============================================

const ADJUSTMENT_STORAGE_KEY =
  '@noormuslim/calendar/hijri-adjustment-v1';

// ============================================
// CONSTANTS
// ============================================

const WEEKDAYS = [
  'الأحد',
  'الإثنين',
  'الثلاثاء',
  'الأربعاء',
  'الخميس',
  'الجمعة',
  'السبت',
];

// ============================================
// TYPES
// ============================================

type HijriMonth = {
  month: number;
  year: number;
};

// ============================================
// ARABIC NUMBERS
// ============================================

function toArabicNumber(value: number): string {
  return String(value).replace(
    /\d/g,
    digit => '٠١٢٣٤٥٦٧٨٩'[Number(digit)],
  );
}

function formatGregorianDate(value: string): string {
  if (!value) {
    return '';
  }

  const parts = value.split('-');

  if (parts.length !== 3) {
    return value;
  }

  return `${parts[0]}/${parts[1]}/${parts[2]}`;
}

// ============================================
// SCREEN
// ============================================

export default function HijriCalendarScreen() {
  const [today, setToday] =
    useState<HijriDateInfo | null>(null);

  const [calendarMonth, setCalendarMonth] =
    useState<HijriMonth | null>(null);

  const [monthDays, setMonthDays] =
    useState<HijriCalendarDay[]>([]);

  const [selectedDayNumber, setSelectedDayNumber] =
    useState<number | null>(null);

  const [adjustment, setAdjustment] =
    useState<number | null>(null);

  const [loadingToday, setLoadingToday] =
    useState(true);

  const [loadingMonth, setLoadingMonth] =
    useState(false);

  const [error, setError] =
    useState('');

  const requestId = useRef(0);

  // ==========================================
  // LOAD SAVED ADJUSTMENT
  // ==========================================

  useEffect(() => {
    let active = true;

    const loadAdjustment = async () => {
      try {
        const saved = await AsyncStorage.getItem(
          ADJUSTMENT_STORAGE_KEY,
        );

        if (!active) {
          return;
        }

        const value = Number(saved ?? 0);

        setAdjustment(
          Number.isInteger(value) &&
            value >= -2 &&
            value <= 2
            ? value
            : 0,
        );
      } catch {
        if (active) {
          setAdjustment(0);
        }
      }
    };

    void loadAdjustment();

    return () => {
      active = false;
    };
  }, []);

  // ==========================================
  // LOAD CURRENT HIJRI DATE
  // ==========================================

  useEffect(() => {
    if (adjustment === null) {
      return;
    }

    let active = true;

    const loadToday = async () => {
      setLoadingToday(true);
      setError('');

      try {
        const current = await getCurrentHijriDate(
          new Date(),
          adjustment,
        );

        if (!active) {
          return;
        }

        setToday(current);

        setCalendarMonth({
          month: current.month,
          year: current.year,
        });

        setSelectedDayNumber(current.day);
      } catch (e) {
        if (active) {
          setError(
            e instanceof Error
              ? e.message
              : 'تعذر تحميل التاريخ الهجري.',
          );
        }
      } finally {
        if (active) {
          setLoadingToday(false);
        }
      }
    };

    void loadToday();

    return () => {
      active = false;
    };
  }, [adjustment]);

  // ==========================================
  // LOAD SELECTED HIJRI MONTH
  // ==========================================

  useEffect(() => {
    if (
      !calendarMonth ||
      adjustment === null
    ) {
      return;
    }

    let active = true;

    const currentRequest = ++requestId.current;

    const loadMonth = async () => {
      setLoadingMonth(true);
      setError('');

      try {
        const result = await getHijriMonth(
          calendarMonth.month,
          calendarMonth.year,
          adjustment,
        );

        if (
          !active ||
          currentRequest !== requestId.current
        ) {
          return;
        }

        setMonthDays(result);

        setSelectedDayNumber(current => {
          if (
            current !== null &&
            result.some(day => day.day === current)
          ) {
            return current;
          }

          return result[0]?.day ?? null;
        });
      } catch (e) {
        if (
          active &&
          currentRequest === requestId.current
        ) {
          setMonthDays([]);

          setError(
            e instanceof Error
              ? e.message
              : 'تعذر تحميل الشهر الهجري.',
          );
        }
      } finally {
        if (
          active &&
          currentRequest === requestId.current
        ) {
          setLoadingMonth(false);
        }
      }
    };

    void loadMonth();

    return () => {
      active = false;
    };
  }, [calendarMonth, adjustment]);

  // ==========================================
  // SELECTED DAY
  // ==========================================

  const selectedDay = useMemo(
    () =>
      monthDays.find(
        day => day.day === selectedDayNumber,
      ) ?? null,
    [monthDays, selectedDayNumber],
  );

  // ==========================================
  // CALENDAR CELLS
  // ==========================================

  const firstWeekday = useMemo(() => {
    if (monthDays.length === 0) {
      return 0;
    }

    return getCalendarWeekdayIndex(
      monthDays[0].gregorianDate,
    );
  }, [monthDays]);

  const calendarCells = useMemo<
    Array<HijriCalendarDay | null>
  >(() => {
    return [
      ...Array.from(
        {length: firstWeekday},
        () => null,
      ),
      ...monthDays,
    ];
  }, [firstWeekday, monthDays]);

  // ==========================================
  // MONTH NAVIGATION
  // ==========================================

  const changeMonth = (direction: -1 | 1) => {
    if (!calendarMonth) {
      return;
    }

    let nextMonth =
      calendarMonth.month + direction;

    let nextYear = calendarMonth.year;

    if (nextMonth > 12) {
      nextMonth = 1;
      nextYear += 1;
    } else if (nextMonth < 1) {
      nextMonth = 12;
      nextYear -= 1;
    }

    setCalendarMonth({
      month: nextMonth,
      year: nextYear,
    });

    setSelectedDayNumber(1);
  };

  // ==========================================
  // RETURN TO TODAY
  // ==========================================

  const goToToday = () => {
    if (!today) {
      return;
    }

    setCalendarMonth({
      month: today.month,
      year: today.year,
    });

    setSelectedDayNumber(today.day);
  };

  // ==========================================
  // ADJUSTMENT
  // ==========================================

  const changeAdjustment = async (
    direction: -1 | 1,
  ) => {
    if (adjustment === null) {
      return;
    }

    const nextValue = Math.max(
      -2,
      Math.min(2, adjustment + direction),
    );

    if (nextValue === adjustment) {
      return;
    }

    setAdjustment(nextValue);

    try {
      await AsyncStorage.setItem(
        ADJUSTMENT_STORAGE_KEY,
        String(nextValue),
      );
    } catch {
      // Conserver le réglage dans la session.
    }
  };

  // ==========================================
  // CURRENT DAY TEST
  // ==========================================

  const isToday = (
    day: HijriCalendarDay,
  ): boolean => {
    return Boolean(
      today &&
      day.day === today.day &&
      day.month === today.month &&
      day.year === today.year,
    );
  };

  // ==========================================
  // MONTH TITLE
  // ==========================================

  const monthTitle = calendarMonth
    ? HIJRI_MONTHS_AR[
        calendarMonth.month - 1
      ]
    : '';

  // ==========================================
  // UI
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
              التقويم الهجري
            </Text>

            <Text style={styles.headerSubtitle}>
              التقويم الإسلامي
            </Text>

            <Text style={styles.headerDescription}>
              أيام وشهور ومناسبات المسلمين
            </Text>
          </View>

          <View style={styles.headerIcon}>
            <Text style={styles.headerEmoji}>
              📅
            </Text>
          </View>
        </View>

        {/* CURRENT DATE */}

        <View style={styles.todayCard}>
          <View style={styles.todayIcon}>
            <Text style={styles.todayEmoji}>
              🌙
            </Text>
          </View>

          <View style={styles.todayInfo}>
            <Text style={styles.todayLabel}>
              تاريخ اليوم الهجري
            </Text>

            {loadingToday ? (
              <ActivityIndicator
                color="#FFFFFF"
                style={styles.todayLoading}
              />
            ) : today ? (
              <Text style={styles.todayDate}>
                {toArabicNumber(today.day)}{' '}
                {today.monthNameAr}{' '}
                {toArabicNumber(today.year)} هـ
              </Text>
            ) : (
              <Text style={styles.todayDate}>
                التاريخ غير متاح
              </Text>
            )}
          </View>
        </View>

        {/* MONTH NAVIGATION */}

        <View style={styles.monthNavigation}>
          <Pressable
            onPress={() => changeMonth(-1)}
            disabled={!calendarMonth || loadingMonth}
            style={styles.monthArrow}>
            <Text style={styles.monthArrowText}>
              ‹
            </Text>
          </Pressable>

          <View style={styles.monthTitleContainer}>
            <Text style={styles.monthTitle}>
              {monthTitle}
            </Text>

            <Text style={styles.yearTitle}>
              {calendarMonth
                ? `${toArabicNumber(calendarMonth.year)} هـ`
                : ''}
            </Text>
          </View>

          <Pressable
            onPress={() => changeMonth(1)}
            disabled={!calendarMonth || loadingMonth}
            style={styles.monthArrow}>
            <Text style={styles.monthArrowText}>
              ›
            </Text>
          </Pressable>
        </View>

        {/* TODAY BUTTON */}

        <Pressable
          onPress={goToToday}
          disabled={!today || loadingToday}
          style={styles.todayButton}>
          <Text style={styles.todayButtonText}>
            العودة إلى اليوم
          </Text>
        </Pressable>

        {/* WEEKDAYS */}

        <View style={styles.weekdaysRow}>
          {WEEKDAYS.map(day => (
            <View
              key={day}
              style={styles.weekdayCell}>
              <Text style={styles.weekdayText}>
                {day}
              </Text>
            </View>
          ))}
        </View>

        {/* CALENDAR */}

        {loadingMonth ? (
          <View style={styles.loadingCalendar}>
            <ActivityIndicator
              size="large"
              color={Colors.primary}
            />

            <Text style={styles.loadingText}>
              جارٍ تحميل الشهر...
            </Text>
          </View>
        ) : error ? (
          <View style={styles.errorCard}>
            <Text style={styles.errorText}>
              {error}
            </Text>

            <Pressable
              style={styles.retryButton}
              onPress={goToToday}>
              <Text style={styles.retryText}>
                العودة إلى اليوم
              </Text>
            </Pressable>
          </View>
        ) : (
          <View style={styles.calendarCard}>
            <View style={styles.daysGrid}>
              {calendarCells.map((day, index) => {
                if (!day) {
                  return (
                    <View
                      key={`empty-${index}`}
                      style={styles.dayCell}
                    />
                  );
                }

                const selected =
                  selectedDayNumber === day.day;

                const todaySelected = isToday(day);

                const hasHoliday =
                  day.holidays.length > 0;

                return (
                  <Pressable
                    key={`${day.year}-${day.month}-${day.day}`}
                    onPress={() =>
                      setSelectedDayNumber(day.day)
                    }
                    style={[
                      styles.dayCell,
                      styles.dayButton,
                      todaySelected &&
                        styles.todayDayButton,
                      selected &&
                        styles.selectedDayButton,
                    ]}>

                    <Text
                      style={[
                        styles.hijriDayNumber,
                        todaySelected &&
                          styles.todayDayText,
                        selected &&
                          styles.selectedDayText,
                      ]}>
                      {toArabicNumber(day.day)}
                    </Text>

                    <Text
                      style={[
                        styles.gregorianDayNumber,
                        selected &&
                          styles.selectedDayText,
                      ]}>
                      {formatGregorianDate(
                        day.gregorianDate,
                      ).split('/')[0]}
                    </Text>

                    {hasHoliday ? (
                      <View
                        style={[
                          styles.holidayDot,
                          selected &&
                            styles.selectedHolidayDot,
                        ]}
                      />
                    ) : null}
                  </Pressable>
                );
              })}
            </View>

            <View style={styles.legend}>
              <View style={styles.legendItem}>
                <View style={styles.todayLegendDot} />
                <Text style={styles.legendText}>
                  اليوم
                </Text>
              </View>

              <View style={styles.legendItem}>
                <View style={styles.holidayLegendDot} />
                <Text style={styles.legendText}>
                  مناسبة
                </Text>
              </View>
            </View>
          </View>
        )}

        {/* SELECTED DATE DETAILS */}

        {selectedDay && !loadingMonth ? (
          <View style={styles.selectedDateCard}>
            <Text style={styles.selectedDateTitle}>
              تفاصيل اليوم
            </Text>

            <Text style={styles.selectedDateHijri}>
              {toArabicNumber(selectedDay.day)}{' '}
              {monthTitle}{' '}
              {toArabicNumber(selectedDay.year)} هـ
            </Text>

            <View style={styles.dateDetailsRow}>
              <Text style={styles.dateDetailLabel}>
                التاريخ الميلادي
              </Text>

              <Text style={styles.dateDetailValue}>
                {formatGregorianDate(
                  selectedDay.gregorianDate,
                )}
              </Text>
            </View>

            {selectedDay.weekdayAr ? (
              <View style={styles.dateDetailsRow}>
                <Text style={styles.dateDetailLabel}>
                  يوم الأسبوع
                </Text>

                <Text style={styles.dateDetailValue}>
                  {selectedDay.weekdayAr}
                </Text>
              </View>
            ) : null}

            <View style={styles.eventsContainer}>
              <Text style={styles.eventsTitle}>
                المناسبات الإسلامية
              </Text>

              {selectedDay.holidays.length > 0 ? (
                selectedDay.holidays.map(
                  (holiday, index) => (
                    <View
                      key={`${holiday}-${index}`}
                      style={styles.eventItem}>
                      <Text style={styles.eventIcon}>
                        ✦
                      </Text>

                      <Text style={styles.eventText}>
                        {holiday}
                      </Text>
                    </View>
                  ),
                )
              ) : (
                <Text style={styles.noEvents}>
                  لا توجد مناسبة مسجلة لهذا اليوم في التقويم.
                </Text>
              )}
            </View>
          </View>
        ) : null}

        {/* CALENDAR ADJUSTMENT */}

        <View style={styles.adjustmentCard}>
          <Text style={styles.adjustmentTitle}>
            تعديل التاريخ الهجري
          </Text>

          <Text style={styles.adjustmentDescription}>
            يمكن تقديم أو تأخير التاريخ حسب الإعلان المحلي لرؤية الهلال.
          </Text>

          <View style={styles.adjustmentControls}>
            <Pressable
              onPress={() => changeAdjustment(-1)}
              disabled={adjustment === null || adjustment <= -2}
              style={styles.adjustmentButton}>
              <Text style={styles.adjustmentButtonText}>
                −
              </Text>
            </Pressable>

            <Text style={styles.adjustmentValue}>
              {adjustment === null
                ? '...'
                : adjustment === 0
                  ? '٠ يوم'
                  : `${adjustment > 0 ? '+' : ''}${toArabicNumber(adjustment)} يوم`}
            </Text>

            <Pressable
              onPress={() => changeAdjustment(1)}
              disabled={adjustment === null || adjustment >= 2}
              style={styles.adjustmentButton}>
              <Text style={styles.adjustmentButtonText}>
                +
              </Text>
            </Pressable>
          </View>

          <Text style={styles.adjustmentNote}>
            التاريخ محسوب وقد يختلف عن الإعلان الرسمي في تونس.
          </Text>
        </View>

        {/* FOOTER */}

        <Text style={styles.footer}>
          نور المسلم
        </Text>

      </ScrollView>
    </SafeAreaView>
  );
}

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
    fontSize: 27,
    fontWeight: '800',
    color: Colors.primaryDark,
  },

  headerSubtitle: {
    fontSize: 15,
    color: Colors.primary,
    fontWeight: '700',
    marginTop: 5,
  },

  headerDescription: {
    fontSize: 11,
    color: Colors.textSecondary,
    marginTop: 4,
  },

  headerIcon: {
    width: 55,
    height: 55,
    borderRadius: Radius.lg,
    backgroundColor: Colors.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
  },

  headerEmoji: {
    fontSize: 29,
  },

  todayCard: {
    flexDirection: 'row-reverse',
    alignItems: 'center',
    backgroundColor: Colors.primaryDark,
    padding: Spacing.lg,
    borderRadius: Radius.xl,
    marginBottom: Spacing.lg,
  },

  todayIcon: {
    width: 48,
    height: 48,
    borderRadius: 15,
    backgroundColor: 'rgba(255,255,255,0.13)',
    justifyContent: 'center',
    alignItems: 'center',
  },

  todayEmoji: {
    fontSize: 27,
  },

  todayInfo: {
    flex: 1,
    alignItems: 'flex-end',
    marginRight: 13,
  },

  todayLabel: {
    fontSize: 12,
    color: '#D6E7DA',
  },

  todayDate: {
    fontSize: 19,
    fontWeight: '800',
    color: '#FFFFFF',
    marginTop: 6,
    textAlign: 'right',
  },

  todayLoading: {
    marginTop: 10,
  },

  monthNavigation: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: Colors.surface,
    borderRadius: Radius.lg,
    padding: Spacing.sm,
    borderWidth: 1,
    borderColor: Colors.border,
  },

  monthArrow: {
    width: 43,
    height: 43,
    borderRadius: 12,
    backgroundColor: Colors.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
  },

  monthArrowText: {
    color: Colors.primaryDark,
    fontSize: 29,
    fontWeight: '700',
  },

  monthTitleContainer: {
    alignItems: 'center',
  },

  monthTitle: {
    color: Colors.primaryDark,
    fontSize: 19,
    fontWeight: '800',
  },

  yearTitle: {
    color: Colors.textSecondary,
    fontSize: 12,
    marginTop: 3,
  },

  todayButton: {
    alignSelf: 'center',
    backgroundColor: Colors.primaryLight,
    borderRadius: Radius.md,
    paddingHorizontal: 18,
    paddingVertical: 9,
    marginTop: Spacing.md,
    marginBottom: Spacing.md,
  },

  todayButtonText: {
    color: Colors.primaryDark,
    fontSize: 12,
    fontWeight: '700',
  },

  weekdaysRow: {
    flexDirection: 'row',
    marginBottom: 7,
  },

  weekdayCell: {
    width: '14.2857%',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 9,
  },

  weekdayText: {
    color: Colors.primaryDark,
    fontSize: 10,
    fontWeight: '700',
    textAlign: 'center',
  },

  calendarCard: {
    backgroundColor: Colors.surface,
    borderRadius: Radius.lg,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: 8,
  },

  daysGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },

  dayCell: {
    width: '14.2857%',
    aspectRatio: 0.9,
    padding: 2,
  },

  dayButton: {
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 10,
    marginBottom: 3,
  },

  todayDayButton: {
    backgroundColor: Colors.primaryLight,
    borderWidth: 1,
    borderColor: Colors.primary,
  },

  selectedDayButton: {
    backgroundColor: Colors.primaryDark,
  },

  hijriDayNumber: {
    fontSize: 17,
    fontWeight: '800',
    color: Colors.text,
  },

  gregorianDayNumber: {
    fontSize: 10,
    color: Colors.textSecondary,
    marginTop: 3,
  },

  todayDayText: {
    color: Colors.primaryDark,
  },

  selectedDayText: {
    color: '#FFFFFF',
  },

  holidayDot: {
    width: 5,
    height: 5,
    borderRadius: 3,
    backgroundColor: '#C99A34',
    marginTop: 3,
  },

  selectedHolidayDot: {
    backgroundColor: '#FFFFFF',
  },

  legend: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 25,
    paddingTop: 12,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: Colors.border,
    marginTop: 5,
  },

  legendItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },

  todayLegendDot: {
    width: 9,
    height: 9,
    borderRadius: 5,
    backgroundColor: Colors.primary,
  },

  holidayLegendDot: {
    width: 9,
    height: 9,
    borderRadius: 5,
    backgroundColor: '#C99A34',
  },

  legendText: {
    fontSize: 11,
    color: Colors.textSecondary,
  },

  loadingCalendar: {
    minHeight: 180,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: Colors.surface,
    borderRadius: Radius.lg,
  },

  loadingText: {
    fontSize: 12,
    color: Colors.textSecondary,
    marginTop: 12,
  },

  errorCard: {
    backgroundColor: Colors.surface,
    borderRadius: Radius.lg,
    padding: Spacing.lg,
    alignItems: 'center',
  },

  errorText: {
    color: Colors.error,
    textAlign: 'center',
    lineHeight: 22,
  },

  retryButton: {
    backgroundColor: Colors.primary,
    borderRadius: Radius.md,
    paddingHorizontal: 18,
    paddingVertical: 10,
    marginTop: 13,
  },

  retryText: {
    color: '#FFFFFF',
    fontWeight: '700',
  },

  selectedDateCard: {
    backgroundColor: Colors.surface,
    borderRadius: Radius.xl,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: Spacing.lg,
    marginTop: Spacing.lg,
  },

  selectedDateTitle: {
    color: Colors.primaryDark,
    fontSize: 17,
    fontWeight: '800',
    textAlign: 'right',
  },

  selectedDateHijri: {
    color: Colors.primary,
    fontSize: 21,
    fontWeight: '800',
    textAlign: 'right',
    marginTop: 11,
    marginBottom: 12,
  },

  dateDetailsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 9,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: Colors.border,
  },

  dateDetailLabel: {
    color: Colors.textSecondary,
    fontSize: 12,
  },

  dateDetailValue: {
    color: Colors.text,
    fontSize: 13,
    fontWeight: '700',
  },

  eventsContainer: {
    marginTop: Spacing.md,
  },

  eventsTitle: {
    fontSize: 15,
    fontWeight: '800',
    color: Colors.primaryDark,
    textAlign: 'right',
    marginBottom: 9,
  },

  eventItem: {
    flexDirection: 'row-reverse',
    alignItems: 'center',
    paddingVertical: 7,
  },

  eventIcon: {
    color: '#C99A34',
    fontSize: 17,
    marginLeft: 9,
  },

  eventText: {
    color: Colors.text,
    fontSize: 13,
    flex: 1,
    textAlign: 'right',
  },

  noEvents: {
    color: Colors.textSecondary,
    fontSize: 12,
    textAlign: 'right',
    lineHeight: 22,
  },

  adjustmentCard: {
    marginTop: Spacing.lg,
    borderRadius: Radius.lg,
    backgroundColor: Colors.primaryLight,
    padding: Spacing.md,
  },

  adjustmentTitle: {
    color: Colors.primaryDark,
    fontSize: 15,
    fontWeight: '800',
    textAlign: 'right',
  },

  adjustmentDescription: {
    color: Colors.textSecondary,
    fontSize: 11,
    textAlign: 'right',
    lineHeight: 20,
    marginTop: 6,
  },

  adjustmentControls: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 22,
    marginTop: 13,
  },

  adjustmentButton: {
    width: 38,
    height: 38,
    borderRadius: 12,
    backgroundColor: Colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: Colors.border,
  },

  adjustmentButtonText: {
    color: Colors.primaryDark,
    fontSize: 22,
    fontWeight: '800',
  },

  adjustmentValue: {
    minWidth: 75,
    color: Colors.primaryDark,
    fontSize: 15,
    fontWeight: '800',
    textAlign: 'center',
  },

  adjustmentNote: {
    color: Colors.textSecondary,
    fontSize: 10,
    textAlign: 'center',
    marginTop: 11,
  },

  footer: {
    color: Colors.textSecondary,
    fontSize: 11,
    textAlign: 'center',
    marginTop: Spacing.xl,
  },
});
