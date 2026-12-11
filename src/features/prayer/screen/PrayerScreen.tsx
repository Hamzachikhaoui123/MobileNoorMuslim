
import React, {useCallback, useEffect, useState} from 'react';

import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';

import {SafeAreaView} from 'react-native-safe-area-context';

import LocationService from '../../../services/LocationService';

import PrayerService from '../services/prayerService';

import type {
  PrayerDay,
  PrayerTimings,
} from '../services/prayerService';

import {
  Colors,
  Spacing,
  Radius,
} from '../../../theme';

import NearbyMosquesSection from './NearbyMosquesSection'
import {
  useNavigation,
  NavigationProp,
} from '@react-navigation/native';

import {MainTabParamList} from '../../../navigation/types';
type PrayerItem = {
  key: keyof PrayerTimings;
  name: string;
  arabic: string;
  icon: string;
};

const PRAYERS: PrayerItem[] = [
  {
    key: 'Fajr',
    name: 'Fajr',
    arabic: 'الفجر',
    icon: '🌅',
  },
  {
    key: 'Sunrise',
    name: 'Lever du soleil',
    arabic: 'الشروق',
    icon: '🌄',
  },
  {
    key: 'Dhuhr',
    name: 'Dhuhr',
    arabic: 'الظهر',
    icon: '☀️',
  },
  {
    key: 'Asr',
    name: 'Asr',
    arabic: 'العصر',
    icon: '🌤️',
  },
  {
    key: 'Maghrib',
    name: 'Maghrib',
    arabic: 'المغرب',
    icon: '🌇',
  },
  {
    key: 'Isha',
    name: 'Isha',
    arabic: 'العشاء',
    icon: '🌙',
  },
];

const formatTime = (time: string): string => {
  if (!time || time === '--:--') {
    return '--:--';
  }

  return time.substring(0, 5);
};

const PrayerScreen = () => {
  // Horaires de prière
  const [prayerData, setPrayerData] =
    useState<PrayerDay | null>(null);
const navigation =
  useNavigation<NavigationProp<MainTabParamList>>();
  // Position GPS
  const [coordinates, setCoordinates] = useState<{
    latitude: number;
    longitude: number;
  } | null>(null);

  // Ville et pays
  const [locationName, setLocationName] =
    useState('Localisation non définie');

  // États de chargement
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  /**
   * Charger la localisation et les horaires.
   */
  const loadPrayerData = useCallback(async () => {
    try {
      setLoading(true);
      setError('');

      // 1. Récupérer la position GPS
      const currentLocation =
        await LocationService.getCurrentLocation();

      const latitude = currentLocation.latitude;
      const longitude = currentLocation.longitude;

      // 2. Enregistrer les coordonnées
      setCoordinates({
        latitude,
        longitude,
      });

      // 3. Charger ville et horaires en parallèle
      const [city, data] = await Promise.all([
        PrayerService.getCityAndCountry(
          latitude,
          longitude,
        ),

        PrayerService.getPrayerTimes(
          latitude,
          longitude,
        ),
      ]);

      // 4. Mettre à jour les données
      setLocationName(
        `${city.city}, ${city.country}`,
      );

      setPrayerData(data);

    } catch (e) {
      console.error('Erreur PrayerScreen:', e);

      setError(
        e instanceof Error
          ? e.message
          : 'Impossible de charger les horaires de prière.',
      );

    } finally {
      setLoading(false);
    }
  }, []);

  // Chargement initial
  useEffect(() => {
    loadPrayerData();
  }, [loadPrayerData]);

  return (
    <SafeAreaView
      style={styles.safeArea}
      edges={['top']}
    >
      <ScrollView
        style={styles.container}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
        automaticallyAdjustContentInsets={false}
        contentInsetAdjustmentBehavior="never"
      >

        {/* Header */}
        <View style={styles.header}>
          <Text style={styles.title}>
            Horaires de prière
          </Text>

          <Text style={styles.subtitle}>
            مواقيت الصلاة
          </Text>
        </View>

        {/* Localisation */}
        <View style={styles.locationCard}>
          <Text style={styles.locationIcon}>
            📍
          </Text>

          <View style={styles.locationInfo}>
            <Text style={styles.locationLabel}>
              Ma localisation
            </Text>

            <Text style={styles.locationName}>
              {locationName}
            </Text>
          </View>

          <Pressable
            style={[
              styles.refreshButton,
              loading && styles.disabledButton,
            ]}
            onPress={loadPrayerData}
            disabled={loading}
          >
            <Text style={styles.refreshText}>
              Actualiser
            </Text>
          </Pressable>
        </View>

        {/* Chargement */}
        {loading && (
          <View style={styles.loadingContainer}>
            <ActivityIndicator
              size="large"
              color={Colors.primary}
            />

            <Text style={styles.loadingText}>
              Chargement des horaires...
            </Text>
          </View>
        )}

        {/* Erreur */}
        {!loading && error !== '' && (
          <View style={styles.errorCard}>
            <Text style={styles.errorText}>
              {error}
            </Text>

            <Pressable
              style={styles.retryButton}
              onPress={loadPrayerData}
            >
              <Text style={styles.retryText}>
                Réessayer
              </Text>
            </Pressable>
          </View>
        )}

        {/* Données des prières */}
        {!loading && prayerData !== null && (
          <>

            {/* Date Hijri */}
            <View style={styles.hijriCard}>
              <Text style={styles.moonIcon}>
                🌙
              </Text>

              <View style={styles.hijriInfo}>
                <Text style={styles.hijriLabel}>
                  Date Hijri
                </Text>

                <Text style={styles.hijriDate}>
                  {prayerData.hijriDate}
                </Text>

                <Text style={styles.hijriMonth}>
                  {prayerData.hijriMonth}{' '}
                  {prayerData.hijriYear}
                </Text>
              </View>
            </View>

            {/* Liste des horaires */}
            <Text style={styles.sectionTitle}>
              Les horaires du jour
            </Text>

            <View style={styles.prayerList}>
              {PRAYERS.map(prayer => (
                <View
                  key={prayer.key}
                  style={styles.prayerItem}
                >
                  <View style={styles.prayerInfo}>
                    <Text style={styles.prayerIcon}>
                      {prayer.icon}
                    </Text>

                    <View>
                      <Text style={styles.prayerName}>
                        {prayer.name}
                      </Text>

                      <Text style={styles.prayerArabic}>
                        {prayer.arabic}
                      </Text>
                    </View>
                  </View>

                  <Text style={styles.prayerTime}>
                    {formatTime(
                      prayerData.timings[prayer.key],
                    )}
                  </Text>
                </View>
              ))}
            </View>

          </>
        )}

        {/* Mosquées à proximité */}
 {/* Mosquées à proximité */}
<NearbyMosquesSection
  latitude={coordinates?.latitude ?? null}
  longitude={coordinates?.longitude ?? null}
  onPressSeeAll={() => {
    navigation.getParent()?.navigate('NearbyMosques' as never);
  }}
/>
        {/* Footer */}
        <Text style={styles.footer}>
          NoorMuslim • نور المسلم
        </Text>

      </ScrollView>
    </SafeAreaView>
  );
};

export default PrayerScreen;

// Styles
const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: Colors.background,
  },

  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },

  content: {
    padding: Spacing.md,
    paddingBottom: 35,
  },

  header: {
    marginBottom: Spacing.lg,
  },

  title: {
    fontSize: 25,
    fontWeight: '700',
    color: Colors.primaryDark,
  },

  subtitle: {
    fontSize: 15,
    color: Colors.textSecondary,
    marginTop: 5,
  },

  locationCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.surface,
    padding: Spacing.md,
    borderRadius: Radius.lg,
    marginBottom: Spacing.lg,
  },

  locationIcon: {
    fontSize: 23,
    marginRight: Spacing.sm,
  },

  locationInfo: {
    flex: 1,
  },

  locationLabel: {
    fontSize: 12,
    color: Colors.textSecondary,
  },

  locationName: {
    fontSize: 14,
    fontWeight: '700',
    color: Colors.text,
    marginTop: 4,
  },

  refreshButton: {
    backgroundColor: Colors.primary,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: Radius.md,
  },

  disabledButton: {
    opacity: 0.5,
  },

  refreshText: {
    color: Colors.white,
    fontSize: 12,
    fontWeight: '600',
  },

  loadingContainer: {
    alignItems: 'center',
    paddingVertical: 40,
  },

  loadingText: {
    marginTop: 12,
    color: Colors.textSecondary,
  },

  errorCard: {
    padding: 18,
    backgroundColor: Colors.surface,
    borderRadius: Radius.lg,
    alignItems: 'center',
  },

  errorText: {
    color: Colors.error,
    textAlign: 'center',
    marginBottom: 15,
  },

  retryButton: {
    paddingHorizontal: 20,
    paddingVertical: 12,
    backgroundColor: Colors.primary,
    borderRadius: Radius.md,
  },

  retryText: {
    color: Colors.white,
    fontWeight: '600',
  },

  hijriCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.primaryLight,
    padding: Spacing.lg,
    borderRadius: Radius.lg,
    marginBottom: Spacing.lg,
  },

  moonIcon: {
    fontSize: 35,
    marginRight: Spacing.md,
  },

  hijriInfo: {
    flex: 1,
  },

  hijriLabel: {
    color: Colors.textSecondary,
    fontSize: 12,
  },

  hijriDate: {
    color: Colors.primaryDark,
    fontSize: 23,
    fontWeight: '700',
    marginTop: 4,
  },

  hijriMonth: {
    color: Colors.text,
    fontSize: 14,
    marginTop: 3,
  },

  sectionTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: Colors.text,
    marginBottom: Spacing.md,
  },

  prayerList: {
    backgroundColor: Colors.surface,
    borderRadius: Radius.lg,
    paddingHorizontal: Spacing.md,
  },

  prayerItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: Spacing.md,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: Colors.border,
  },

  prayerInfo: {
    flexDirection: 'row',
    alignItems: 'center',
  },

  prayerIcon: {
    fontSize: 23,
    marginRight: Spacing.md,
  },

  prayerName: {
    fontSize: 15,
    fontWeight: '600',
    color: Colors.text,
  },

  prayerArabic: {
    fontSize: 12,
    color: Colors.textSecondary,
    marginTop: 3,
  },

  prayerTime: {
    fontSize: 17,
    fontWeight: '700',
    color: Colors.primary,
  },

  footer: {
    textAlign: 'center',
    color: Colors.textSecondary,
    fontSize: 11,
    marginTop: Spacing.xl,
  },
});
