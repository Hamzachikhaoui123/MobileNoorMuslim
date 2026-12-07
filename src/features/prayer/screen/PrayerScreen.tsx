
import React, {useCallback, useEffect, useState} from 'react';
import {
  ActivityIndicator,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';

import {getPrayerTimes, PrayerData} from '../services/prayerService';
import {Colors, Spacing, Radius} from '../../../theme';

const PRAYERS = [
  {key: 'Fajr', name: 'Fajr', arabic: 'الفجر', icon: '🌙'},
  {key: 'Dhuhr', name: 'Dhuhr', arabic: 'الظهر', icon: '☀️'},
  {key: 'Asr', name: 'Asr', arabic: 'العصر', icon: '🌤️'},
  {key: 'Maghrib', name: 'Maghrib', arabic: 'المغرب', icon: '🌇'},
  {key: 'Isha', name: 'Isha', arabic: 'العشاء', icon: '🌃'},
] as const;

export default function PrayerScreen() {
  const [prayerData, setPrayerData] = useState<PrayerData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadPrayerTimes = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);

      const data = await getPrayerTimes();
      setPrayerData(data);
    } catch (err) {
      console.error('Prayer API error:', err);
      setError(
        'Impossible de charger les horaires. Vérifie ta connexion Internet.',
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadPrayerTimes();
  }, [loadPrayerTimes]);

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color={Colors.primary} />
        <Text style={styles.loadingText}>Chargement des horaires...</Text>
      </View>
    );
  }

  if (error || !prayerData) {
    return (
      <View style={styles.center}>
        <Text style={styles.errorIcon}>⚠️</Text>
        <Text style={styles.errorText}>
          {error ?? 'Aucune donnée disponible.'}
        </Text>

        <TouchableOpacity
          style={styles.retryButton}
          onPress={loadPrayerTimes}>
          <Text style={styles.retryText}>Réessayer</Text>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}>
      <View style={styles.header}>
        <Text style={styles.title}>Horaires de prière</Text>
        <Text style={styles.location}>📍 {prayerData.location}</Text>
      </View>

      <View style={styles.hijriCard}>
        <Text style={styles.hijriLabel}>Date hégirienne</Text>
        <Text style={styles.hijriDate}>
          {prayerData.hijriDate}
        </Text>
        <Text style={styles.hijriMonth}>
          {prayerData.hijriMonth} {prayerData.hijriYear}
        </Text>
      </View>

      <Text style={styles.sectionTitle}>Les cinq prières</Text>

      {PRAYERS.map(prayer => (
        <View key={prayer.key} style={styles.prayerCard}>
          <View style={styles.prayerLeft}>
            <Text style={styles.prayerIcon}>{prayer.icon}</Text>
            <View>
              <Text style={styles.prayerName}>{prayer.name}</Text>
              <Text style={styles.prayerArabic}>{prayer.arabic}</Text>
            </View>
          </View>

          <Text style={styles.prayerTime}>
            {prayerData.timings[prayer.key]}
          </Text>
        </View>
      ))}

      <View style={styles.sunriseCard}>
        <Text style={styles.sunriseLabel}>🌅 Lever du soleil</Text>
        <Text style={styles.sunriseTime}>
          {prayerData.timings.Sunrise}
        </Text>
      </View>

      <Text style={styles.footer}>
        Méthode de calcul : Muslim World League
      </Text>

      <TouchableOpacity
        style={styles.refreshButton}
        onPress={loadPrayerTimes}>
        <Text style={styles.refreshText}>Actualiser les horaires</Text>
      </TouchableOpacity>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  content: {
    padding: Spacing.lg,
    paddingBottom: Spacing.xxl,
  },
  center: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: Spacing.xl,
    backgroundColor: Colors.background,
  },
  loadingText: {
    marginTop: Spacing.md,
    color: Colors.textSecondary,
    fontSize: 15,
  },
  errorIcon: {
    fontSize: 40,
    marginBottom: Spacing.md,
  },
  errorText: {
    color: Colors.text,
    fontSize: 16,
    textAlign: 'center',
    marginBottom: Spacing.lg,
  },
  retryButton: {
    backgroundColor: Colors.primary,
    paddingVertical: 12,
    paddingHorizontal: 28,
    borderRadius: Radius.md,
  },
  retryText: {
    color: Colors.white,
    fontWeight: '700',
  },
  header: {
    marginBottom: Spacing.lg,
  },
  title: {
    color: Colors.text,
    fontSize: 25,
    fontWeight: '700',
  },
  location: {
    color: Colors.textSecondary,
    fontSize: 14,
    marginTop: 6,
  },
  hijriCard: {
    backgroundColor: Colors.primary,
    borderRadius: Radius.lg,
    padding: Spacing.lg,
    alignItems: 'center',
    marginBottom: Spacing.xl,
  },
  hijriLabel: {
    color: Colors.white,
    opacity: 0.85,
    fontSize: 14,
  },
  hijriDate: {
    color: Colors.white,
    fontSize: 30,
    fontWeight: '700',
    marginTop: 8,
  },
  hijriMonth: {
    color: Colors.white,
    fontSize: 16,
    marginTop: 4,
  },
  sectionTitle: {
    color: Colors.text,
    fontSize: 19,
    fontWeight: '700',
    marginBottom: Spacing.md,
  },
  prayerCard: {
    backgroundColor: Colors.surface,
    borderRadius: Radius.md,
    padding: Spacing.md,
    marginBottom: Spacing.sm,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderWidth: 1,
    borderColor: Colors.border,
  },
  prayerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  prayerIcon: {
    fontSize: 24,
    marginRight: Spacing.md,
  },
  prayerName: {
    color: Colors.text,
    fontSize: 16,
    fontWeight: '600',
  },
  prayerArabic: {
    color: Colors.textSecondary,
    fontSize: 14,
    marginTop: 3,
  },
  prayerTime: {
    color: Colors.primary,
    fontSize: 20,
    fontWeight: '700',
  },
  sunriseCard: {
    backgroundColor: Colors.secondaryLight,
    padding: Spacing.md,
    borderRadius: Radius.md,
    marginTop: Spacing.sm,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  sunriseLabel: {
    color: Colors.text,
    fontSize: 15,
    fontWeight: '600',
  },
  sunriseTime: {
    color: Colors.text,
    fontSize: 18,
    fontWeight: '700',
  },
  footer: {
    color: Colors.textSecondary,
    fontSize: 12,
    textAlign: 'center',
    marginTop: Spacing.lg,
  },
  refreshButton: {
    marginTop: Spacing.md,
    padding: Spacing.md,
    alignItems: 'center',
  },
  refreshText: {
    color: Colors.primary,
    fontSize: 14,
    fontWeight: '700',
  },
});
