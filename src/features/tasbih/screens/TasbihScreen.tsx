
import React, {useEffect, useState} from 'react';
import {
  View,
  Text,
  StyleSheet,
  Pressable,
  ScrollView,
  Alert,
  ActivityIndicator,
  ViewStyle,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';

import {Colors, Spacing, Radius} from '../../../theme';

const STORAGE_KEY = '@noormuslim_tasbih';

const DHIKR_LIST = [
  {id: 'subhanallah', arabic: 'سُبْحَانَ اللَّهِ', french: 'SubhanAllah'},
  {id: 'alhamdulillah', arabic: 'الْحَمْدُ لِلَّهِ', french: 'Alhamdulillah'},
  {id: 'allahuakbar', arabic: 'اللَّهُ أَكْبَرُ', french: 'Allahu Akbar'},
];

const GOALS = [33, 99, 100];

type History = Record<string, number>;

const getDateKey = (date: Date): string => {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};

const getLastSevenDays = () => {
  return Array.from({length: 7}, (_, index) => {
    const date = new Date();
    date.setHours(0, 0, 0, 0);
    date.setDate(date.getDate() - (6 - index));

    return {
      key: getDateKey(date),
      label: date.toLocaleDateString('fr-FR', {weekday: 'short'}),
      dateLabel: date.toLocaleDateString('fr-FR', {
        day: '2-digit',
        month: '2-digit',
      }),
    };
  });
};

const TasbihScreen = () => {
  const [count, setCount] = useState(0);
  const [goal, setGoal] = useState(33);
  const [selectedDhikr, setSelectedDhikr] = useState(DHIKR_LIST[0]);
  const [dailyCount, setDailyCount] = useState(0);
  const [totalCount, setTotalCount] = useState(0);
  const [history, setHistory] = useState<History>({});
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadData = async () => {
      try {
        const savedData = await AsyncStorage.getItem(STORAGE_KEY);

        if (savedData) {
          const data = JSON.parse(savedData);
          const today = getDateKey(new Date());

          setCount(Number.isInteger(data.count) && data.count >= 0 ? data.count : 0);
          setGoal(GOALS.includes(data.goal) ? data.goal : 33);
          setTotalCount(
            Number.isInteger(data.totalCount) && data.totalCount >= 0
              ? data.totalCount
              : 0,
          );

          const dhikr = DHIKR_LIST.find(
            item => item.id === data.selectedDhikr,
          );
          if (dhikr) {
            setSelectedDhikr(dhikr);
          }

          const savedHistory =
            data.history && typeof data.history === 'object'
              ? data.history
              : {};

          setHistory(savedHistory);

          setDailyCount(
            data.dailyDate === today &&
              Number.isInteger(data.dailyCount) &&
              data.dailyCount >= 0
              ? data.dailyCount
              : 0,
          );
        }
      } catch (error) {
        console.log('Erreur chargement Tasbih:', error);
      } finally {
        setLoading(false);
      }
    };

    loadData();
  }, []);

  useEffect(() => {
    if (loading) {
      return;
    }

    const saveData = async () => {
      try {
        await AsyncStorage.setItem(
          STORAGE_KEY,
          JSON.stringify({
            count,
            goal,
            selectedDhikr: selectedDhikr.id,
            totalCount,
            dailyCount,
            dailyDate: getDateKey(new Date()),
            history,
          }),
        );
      } catch (error) {
        console.log('Erreur sauvegarde Tasbih:', error);
      }
    };

    saveData();
  }, [count, goal, selectedDhikr, totalCount, dailyCount, history, loading]);

  const increment = () => {
    if (count >= goal) {
      Alert.alert('Objectif atteint', 'MashaAllah ! Tu as atteint ton objectif.');
      return;
    }

    const today = getDateKey(new Date());

    setCount(previous => previous + 1);
    setDailyCount(previous => previous + 1);
    setTotalCount(previous => previous + 1);
    setHistory(previous => ({
      ...previous,
      [today]: (previous[today] || 0) + 1,
    }));
  };

  const reset = () => {
    Alert.alert(
      'Réinitialiser le compteur',
      'Veux-tu vraiment remettre le compteur actuel à zéro ? Les statistiques ne seront pas supprimées.',
      [
        {text: 'Annuler', style: 'cancel'},
        {
          text: 'Réinitialiser',
          style: 'destructive',
          onPress: () => setCount(0),
        },
      ],
    );
  };

  const selectDhikr = (item: (typeof DHIKR_LIST)[number]) => {
    if (item.id !== selectedDhikr.id) {
      setSelectedDhikr(item);
      setCount(0);
    }
  };

  const selectGoal = (value: number) => {
    if (value !== goal) {
      setGoal(value);
      setCount(0);
    }
  };

  const progress = Math.min((count / goal) * 100, 100);
  const lastSevenDays = getLastSevenDays();

  const weeklyTotal = lastSevenDays.reduce(
    (sum, day) => sum + (history[day.key] || 0),
    0,
  );

  const bestDay = Math.max(
    0,
    ...lastSevenDays.map(day => history[day.key] || 0),
  );

  const average = Math.round(weeklyTotal / 7);

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color={Colors.primary} />
        <Text style={styles.loadingText}>Chargement du Tasbih...</Text>
      </View>
    );
  }

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}>
      <Text style={styles.header}>📿 Tasbih</Text>
      <Text style={styles.subtitle}>Ton compagnon de Dhikr</Text>

      <View style={styles.dhikrCard}>
        <Text style={styles.sectionTitle}>Choisir le Dhikr</Text>

        {DHIKR_LIST.map(item => {
          const active = selectedDhikr.id === item.id;

          return (
            <Pressable
              key={item.id}
              onPress={() => selectDhikr(item)}
              style={[styles.dhikrOption, active && styles.dhikrActive]}>
              <View>
                <Text style={styles.dhikrArabic}>{item.arabic}</Text>
                <Text style={styles.dhikrFrench}>{item.french}</Text>
              </View>
              {active && <Text style={styles.check}>✓</Text>}
            </Pressable>
          );
        })}
      </View>

      <View style={styles.counterCard}>
        <Text style={styles.counterLabel}>{selectedDhikr.french}</Text>
        <Text style={styles.counter}>{count}</Text>
        <Text style={styles.goalText}>Objectif : {goal}</Text>

        <View style={styles.progressBackground}>
          <View style={[styles.progressBar, {width: `${progress}%`}]} />
        </View>

        <Text style={styles.progressText}>
          {Math.round(progress)} % terminé
        </Text>

        <Pressable
          onPress={increment}
          style={({pressed}) => [
            styles.incrementButton,
            pressed && styles.pressed,
          ]}>
          <Text style={styles.incrementText}>+1</Text>
          <Text style={styles.incrementSubtext}>Appuyer pour compter</Text>
        </Pressable>

        <Pressable onPress={reset} style={styles.resetButton}>
          <Text style={styles.resetText}>↻ Réinitialiser</Text>
        </Pressable>

        <Text style={styles.savedText}>
          ✓ Sauvegarde automatique activée
        </Text>
      </View>

      <View style={styles.goalCard}>
        <Text style={styles.sectionTitle}>Choisir ton objectif</Text>
        <View style={styles.goalOptions}>
          {GOALS.map(item => (
            <Pressable
              key={item}
              onPress={() => selectGoal(item)}
              style={[styles.goalOption, goal === item && styles.goalActive]}>
              <Text
                style={[
                  styles.goalOptionText,
                  goal === item && styles.goalActiveText,
                ]}>
                {item}
              </Text>
            </Pressable>
          ))}
        </View>
      </View>

      <View style={styles.statisticsCard}>
        <Text style={styles.sectionTitle}>Mes statistiques</Text>

        <View style={styles.statisticsRow}>
          <View style={styles.statisticItem}>
            <Text style={styles.statisticValue}>{dailyCount}</Text>
            <Text style={styles.statisticLabel}>Aujourd'hui</Text>
          </View>

          <View style={styles.statisticDivider} />

          <View style={styles.statisticItem}>
            <Text style={styles.statisticValue}>{totalCount}</Text>
            <Text style={styles.statisticLabel}>Total général</Text>
          </View>
        </View>
      </View>

      {/* Historique des 7 derniers jours */}
      <View style={styles.historyCard}>
        <Text style={styles.sectionTitle}>Historique des 7 derniers jours</Text>

        <View style={styles.weekSummary}>
          <View>
            <Text style={styles.weekNumber}>{weeklyTotal}</Text>
            <Text style={styles.statisticLabel}>Répétitions</Text>
          </View>

          <View>
            <Text style={styles.weekNumber}>{bestDay}</Text>
            <Text style={styles.statisticLabel}>Meilleure journée</Text>
          </View>

          <View>
            <Text style={styles.weekNumber}>{average}</Text>
            <Text style={styles.statisticLabel}>Moyenne / jour</Text>
          </View>
        </View>

        {lastSevenDays.map(day => {
          const value = history[day.key] || 0;
       const width: ViewStyle['width'] =
  bestDay > 0 ? `${(value / bestDay) * 100}%` : '0%';

          return (
            <View key={day.key} style={styles.historyRow}>
              <View style={styles.historyDate}>
                <Text style={styles.historyDay}>{day.label}</Text>
                <Text style={styles.historyDateText}>{day.dateLabel}</Text>
              </View>

              <View style={styles.historyProgressBackground}>
                <View
                  style={[styles.historyProgressBar, {width}]}
                />
              </View>

              <Text style={styles.historyValue}>{value}</Text>
            </View>
          );
        })}
      </View>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  content: {
    padding: Spacing.lg,
    paddingBottom: 40,
  },
  loadingContainer: {
    flex: 1,
    backgroundColor: Colors.background,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    marginTop: 12,
    color: Colors.textSecondary,
  },
  header: {
    fontSize: 27,
    fontWeight: '700',
    color: Colors.primaryDark,
  },
  subtitle: {
    color: Colors.textSecondary,
    fontSize: 14,
    marginTop: 5,
    marginBottom: 22,
  },
  dhikrCard: {
    backgroundColor: Colors.surface,
    padding: 18,
    borderRadius: Radius.lg,
    marginBottom: 18,
  },
  sectionTitle: {
    fontSize: 17,
    fontWeight: '700',
    color: Colors.text,
    marginBottom: 14,
  },
  dhikrOption: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 13,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: Radius.md,
    marginBottom: 9,
  },
  dhikrActive: {
    borderColor: Colors.primary,
    backgroundColor: Colors.primaryLight,
  },
  dhikrArabic: {
    fontSize: 21,
    color: Colors.primaryDark,
    textAlign: 'right',
  },
  dhikrFrench: {
    fontSize: 13,
    color: Colors.textSecondary,
    marginTop: 4,
  },
  check: {
    fontSize: 20,
    color: Colors.primary,
    fontWeight: '700',
  },
  counterCard: {
    backgroundColor: Colors.surface,
    borderRadius: Radius.xl,
    padding: 22,
    alignItems: 'center',
    marginBottom: 18,
  },
  counterLabel: {
    fontSize: 16,
    fontWeight: '600',
    color: Colors.primaryDark,
  },
  counter: {
    fontSize: 76,
    fontWeight: '700',
    color: Colors.primaryDark,
    marginVertical: 10,
  },
  goalText: {
    color: Colors.textSecondary,
    fontSize: 14,
    marginBottom: 15,
  },
  progressBackground: {
    width: '100%',
    height: 9,
    backgroundColor: Colors.border,
    borderRadius: 10,
    overflow: 'hidden',
  },
  progressBar: {
    height: '100%',
    backgroundColor: Colors.primary,
    borderRadius: 10,
  },
  progressText: {
    color: Colors.textSecondary,
    marginTop: 9,
    marginBottom: 20,
    fontSize: 12,
  },
  incrementButton: {
    width: 175,
    height: 175,
    borderRadius: 100,
    backgroundColor: Colors.primary,
    justifyContent: 'center',
    alignItems: 'center',
    elevation: 5,
  },
  pressed: {
    opacity: 0.8,
    transform: [{scale: 0.97}],
  },
  incrementText: {
    color: Colors.white,
    fontSize: 48,
    fontWeight: '700',
  },
  incrementSubtext: {
    color: Colors.white,
    fontSize: 11,
    marginTop: 3,
  },
  resetButton: {
    marginTop: 18,
    padding: 10,
  },
  resetText: {
    color: Colors.error,
    fontWeight: '600',
  },
  savedText: {
    marginTop: 8,
    color: Colors.success,
    fontSize: 12,
  },
  goalCard: {
    backgroundColor: Colors.surface,
    padding: 18,
    borderRadius: Radius.lg,
    marginBottom: 18,
  },
  goalOptions: {
    flexDirection: 'row',
    gap: 12,
  },
  goalOption: {
    flex: 1,
    paddingVertical: 13,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: Radius.md,
    alignItems: 'center',
  },
  goalActive: {
    backgroundColor: Colors.primary,
    borderColor: Colors.primary,
  },
  goalOptionText: {
    fontSize: 17,
    fontWeight: '700',
    color: Colors.text,
  },
  goalActiveText: {
    color: Colors.white,
  },
  statisticsCard: {
    backgroundColor: Colors.surface,
    padding: 18,
    borderRadius: Radius.lg,
    marginBottom: 18,
  },
  statisticsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-around',
  },
  statisticItem: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 12,
  },
  statisticValue: {
    fontSize: 28,
    fontWeight: '700',
    color: Colors.primary,
  },
  statisticLabel: {
    fontSize: 12,
    color: Colors.textSecondary,
    marginTop: 5,
    textAlign: 'center',
  },
  statisticDivider: {
    width: 1,
    height: 45,
    backgroundColor: Colors.border,
  },
  historyCard: {
    backgroundColor: Colors.surface,
    padding: 18,
    borderRadius: Radius.lg,
    marginBottom: 18,
  },
  weekSummary: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 22,
  },
  weekNumber: {
    fontSize: 22,
    fontWeight: '700',
    color: Colors.primary,
    textAlign: 'center',
  },
  historyRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 15,
    gap: 10,
  },
  historyDate: {
    width: 55,
  },
  historyDay: {
    fontSize: 12,
    fontWeight: '700',
    color: Colors.text,
    textTransform: 'capitalize',
  },
  historyDateText: {
    fontSize: 11,
    color: Colors.textSecondary,
    marginTop: 2,
  },
  historyProgressBackground: {
    flex: 1,
    height: 8,
    backgroundColor: Colors.border,
    borderRadius: 10,
    overflow: 'hidden',
  },
  historyProgressBar: {
    height: '100%',
    backgroundColor: Colors.primary,
    borderRadius: 10,
  },
  historyValue: {
    width: 35,
    textAlign: 'right',
    fontSize: 12,
    fontWeight: '600',
    color: Colors.text,
  },
});

export default TasbihScreen;
