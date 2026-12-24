
import React, {useCallback, useEffect, useState} from 'react';

import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Pressable,
  Alert,
  ActivityIndicator,
} from 'react-native';

import {SafeAreaView} from 'react-native-safe-area-context';

import {
  useNavigation,
  NavigationProp,
} from '@react-navigation/native';

import {MainTabParamList} from '../../../navigation/types';

import LocationService, {
  LocationResult,
} from '../../../services/LocationService';

import LocationStorageService from '../../../services/LocationStorageService';

import PrayerService, {
  CityLocation,
  PrayerDay,
} from '../../../services/PrayerService';

import {
  Colors,
  Spacing,
  Radius,
} from '../../../theme';

// Section réutilisable des mosquées proches
import NearbyMosquesSection from '../../prayer/screen/NearbyMosquesSection';
import PrayerNotificationService from '../../prayer/services/PrayerNotificationService';

type PrayerItem = {
  name: keyof PrayerDay['timings'];
  arabic: string;
  icon: string;
};

const prayers: PrayerItem[] = [
  {name: 'Fajr', arabic: 'الفجر', icon: '🌅'},
  {name: 'Dhuhr', arabic: 'الظهر', icon: '☀️'},
  {name: 'Asr', arabic: 'العصر', icon: '🌤️'},
  {name: 'Maghrib', arabic: 'المغرب', icon: '🌇'},
  {name: 'Isha', arabic: 'العشاء', icon: '🌙'},
];

const shortcuts = [
  {title: 'Quran', arabic: 'القرآن', icon: '📖', route: 'Quran'},
  {title: 'Adhkar', arabic: 'الأذكار', icon: '🤲', route: 'Adhkar'},
  {title: 'Qibla', arabic: 'القبلة', icon: '🧭', route: 'Qibla'},
  {title: 'Tasbih', arabic: 'التسبيح', icon: '📿', route: 'Tasbih'},
];

const formatTime = (time: string): string => {
  if (!time) {
    return '--:--';
  }

  return time.substring(0, 5);
};

const getMinutes = (time: string): number => {
  const [hours, minutes] = time.split(':').map(Number);
  return hours * 60 + minutes;
};

const HomeScreen = () => {
  const navigation =
    useNavigation<NavigationProp<MainTabParamList>>();

  // Localisation GPS
  const [location, setLocation] =
    useState<LocationResult | null>(null);

  // Ville et pays
  const [cityLocation, setCityLocation] =
    useState<CityLocation | null>(null);

  // Horaires d'aujourd'hui
  const [prayerDay, setPrayerDay] =
    useState<PrayerDay | null>(null);

  // Horaires de demain
  const [tomorrowPrayerDay, setTomorrowPrayerDay] =
    useState<PrayerDay | null>(null);

  const [loadingLocation, setLoadingLocation] =
    useState(false);

  // Heure actuelle
  const [currentTime, setCurrentTime] =
    useState(new Date());

  // Date actuelle
  const formattedDate = currentTime.toLocaleDateString('fr-FR', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });

  // Chargement ville et horaires de prière
// Chargement ville, horaires de prière et notifications Adhan
const loadPrayerData = useCallback(
  async (latitude: number, longitude: number) => {
    try {
      // 1. Récupérer la ville et le pays
      const city = await PrayerService.getCityAndCountry(
        latitude,
        longitude,
      );

      setCityLocation(city);

      // 2. Récupérer les horaires d'aujourd'hui
      const today = await PrayerService.getPrayerTimes(
        latitude,
        longitude,
      );

      // 3. Calculer la date de demain
      const tomorrow = new Date();
      tomorrow.setDate(tomorrow.getDate() + 1);

      // 4. Récupérer les horaires de demain
      const tomorrowData = await PrayerService.getPrayerTimes(
        latitude,
        longitude,
        tomorrow,
      );

      // 5. Mettre à jour les horaires affichés
      setPrayerDay(today);
      setTomorrowPrayerDay(tomorrowData);

      // 6. Programmer les notifications Adhan
      try {
        const scheduledCount =
          await PrayerNotificationService.schedulePrayerNotifications(
            latitude,
            longitude,
            {
              Fajr: true,
              Dhuhr: true,
              Asr: true,
              Maghrib: true,
              Isha: true,
            },
          );

   
      }catch (notificationError) {


  Alert.alert(
    'Autorisation nécessaire',
    'Pour recevoir les notifications Adhan à l’heure exacte, autorisez les alarmes dans les paramètres Android.',
    [
      {
        text: 'Plus tard',
        style: 'cancel',
      },
      {
        text: 'Autoriser',
        onPress: async () => {
          try {
            await PrayerNotificationService.openExactAlarmSettings();
          } catch (error) {
            console.error(
              'Erreur ouverture paramètres alarmes :',
              error,
            );
          }
        },
      },
    ],
  );
}
    } catch (error) {
      console.error(
        '❌ Erreur chargement horaires de prière :',
        error,
      );

      throw error;
    }
  },
  [],
);

  // Charger la dernière localisation enregistrée
  useEffect(() => {
    let isMounted = true;

    const loadSavedLocation = async () => {
      try {
        setLoadingLocation(true);

        const savedLocation =
          await LocationStorageService.getLocation();

        if (!savedLocation || !isMounted) {
          return;
        }

        const saved: LocationResult = {
          latitude: savedLocation.latitude,
          longitude: savedLocation.longitude,
          accuracy: savedLocation.accuracy,
        };

        setLocation(saved);

        await loadPrayerData(
          saved.latitude,
          saved.longitude,
        );
      } catch (error) {
        console.error(
          'Erreur chargement localisation:',
          error,
        );
      } finally {
        if (isMounted) {
          setLoadingLocation(false);
        }
      }
    };

    loadSavedLocation();

    return () => {
      isMounted = false;
    };
  }, [loadPrayerData]);

  // Actualiser l'heure affichée chaque minute
  useEffect(() => {
    const interval = setInterval(() => {
      setCurrentTime(new Date());
    }, 60000);

    return () => clearInterval(interval);
  }, []);

  // Récupérer et sauvegarder la position GPS
  const handleGetLocation = async () => {
    try {
      setLoadingLocation(true);

      const currentLocation =
        await LocationService.getCurrentLocation();

      await LocationStorageService.saveLocation(
        currentLocation,
      );

      setLocation(currentLocation);

      await loadPrayerData(
        currentLocation.latitude,
        currentLocation.longitude,
      );

      Alert.alert(
        'Localisation enregistrée',
        'Les horaires de prière ont été actualisés.',
      );
    } catch (error) {
      console.error('Erreur localisation:', error);

      Alert.alert(
        'Erreur',
        'Impossible de récupérer votre localisation. Vérifiez le GPS et les autorisations.',
      );
    } finally {
      setLoadingLocation(false);
    }
  };

  // Calcul de la prochaine prière
  const getNextPrayer = () => {
    if (!prayerDay) {
      return null;
    }

    const now = currentTime;

    const currentMinutes =
      now.getHours() * 60 + now.getMinutes();

    for (const prayer of prayers) {
      const prayerTime = prayerDay.timings[prayer.name];

      if (getMinutes(prayerTime) > currentMinutes) {
        return {
          name: prayer.name,
          arabic: prayer.arabic,
          time: prayerTime,
          isTomorrow: false,
        };
      }
    }

    if (tomorrowPrayerDay) {
      return {
        name: 'Fajr' as const,
        arabic: 'الفجر',
        time: tomorrowPrayerDay.timings.Fajr,
        isTomorrow: true,
      };
    }

    return null;
  };

  const nextPrayer = getNextPrayer();

  // Calcul du temps restant
  const getRemainingTime = () => {
    if (!nextPrayer) {
      return '--:--:--';
    }

    const now = currentTime;

    const [hours, minutes] = nextPrayer.time
      .split(':')
      .map(Number);

    const target = new Date(now);

    target.setHours(hours, minutes, 0, 0);

    if (nextPrayer.isTomorrow) {
      target.setDate(target.getDate() + 1);
    }

    const difference = Math.max(
      0,
      target.getTime() - now.getTime(),
    );

    const totalSeconds = Math.floor(difference / 1000);

    const h = Math.floor(totalSeconds / 3600);
    const m = Math.floor((totalSeconds % 3600) / 60);
    const s = totalSeconds % 60;

    return [
      String(h).padStart(2, '0'),
      String(m).padStart(2, '0'),
      String(s).padStart(2, '0'),
    ].join(':');
  };

  // Navigation vers les fonctionnalités
  const handleShortcut = (route: string) => {
    navigation.navigate(route as never);
  };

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
          <View>
            <Text style={styles.appName}>نور المسلم</Text>

            <Text style={styles.greeting}>
              السلام عليكم ورحمة الله
            </Text>

            <Text style={styles.date}>
              {formattedDate}
            </Text>
          </View>

          <View style={styles.logo}>
            <Text style={styles.logoText}>☪</Text>
          </View>
        </View>

        {/* Localisation */}
        <View style={styles.locationCard}>
          <View style={styles.locationInfo}>
            <Text style={styles.locationTitle}>
              📍 Ma localisation
            </Text>

            <Text style={styles.locationCity}>
              {cityLocation
                ? `${cityLocation.city}, ${cityLocation.country}`
                : 'Localisation non définie'}
            </Text>

            {location && (
              <Text style={styles.coordinates}>
                {location.latitude.toFixed(4)},{' '}
                {location.longitude.toFixed(4)}
              </Text>
            )}
          </View>

          <Pressable
            style={styles.locationButton}
            onPress={handleGetLocation}
            disabled={loadingLocation}
          >
            {loadingLocation ? (
              <ActivityIndicator color={Colors.white} />
            ) : (
              <Text style={styles.locationButtonText}>
                Actualiser
              </Text>
            )}
          </Pressable>
        </View>

        {/* Prochaine prière */}
        <View style={styles.nextPrayerCard}>
          <Text style={styles.nextPrayerLabel}>
            PROCHAINE PRIÈRE
          </Text>

          {nextPrayer ? (
            <>
              <Text style={styles.nextPrayerName}>
                {nextPrayer.arabic}
              </Text>

              <Text style={styles.nextPrayerFrench}>
                {nextPrayer.name}
                {nextPrayer.isTomorrow ? ' (demain)' : ''}
              </Text>

              <Text style={styles.nextPrayerTime}>
                {formatTime(nextPrayer.time)}
              </Text>

              <View style={styles.countdownContainer}>
                <Text style={styles.countdownLabel}>
                  Temps restant
                </Text>

                <Text style={styles.countdown}>
                  {getRemainingTime()}
                </Text>
              </View>
            </>
          ) : (
            <Text style={styles.emptyText}>
              {loadingLocation
                ? 'Chargement des horaires...'
                : 'Activez votre localisation pour afficher la prochaine prière.'}
            </Text>
          )}
        </View>

        {/* Date Hijri */}
        <View style={styles.hijriCard}>
          <Text style={styles.hijriIcon}>🌙</Text>

          <View style={styles.hijriInfo}>
            <Text style={styles.hijriTitle}>
              Date Hijri
            </Text>

            <Text style={styles.hijriDate}>
              {prayerDay
                ? `${prayerDay.hijriDate} ${prayerDay.hijriMonth} ${prayerDay.hijriYear}`
                : 'Chargement...'}
            </Text>
          </View>
        </View>

        {/* Horaires de prière */}
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>
            Horaires de prière
          </Text>

          <Text style={styles.sectionArabic}>
            مواقيت الصلاة
          </Text>
        </View>

        <View style={styles.prayerList}>
          {prayers.map(prayer => {
            const time = prayerDay?.timings[prayer.name];

            const isNext =
              nextPrayer?.name === prayer.name &&
              !nextPrayer.isTomorrow;

            return (
              <View
                key={prayer.name}
                style={[
                  styles.prayerItem,
                  isNext && styles.prayerItemActive,
                ]}
              >
                <View style={styles.prayerLeft}>
                  <Text style={styles.prayerIcon}>
                    {prayer.icon}
                  </Text>

                  <View>
                    <Text
                      style={[
                        styles.prayerName,
                        isNext && styles.activeText,
                      ]}
                    >
                      {prayer.name}
                    </Text>

                    <Text style={styles.prayerArabic}>
                      {prayer.arabic}
                    </Text>
                  </View>
                </View>

                <Text
                  style={[
                    styles.prayerTime,
                    isNext && styles.activeText,
                  ]}
                >
                  {time ? formatTime(time) : '--:--'}
                </Text>
              </View>
            );
          })}
        </View>

        {/* Mosquées à proximité */}
<NearbyMosquesSection
  latitude={location?.latitude ?? null}
  longitude={location?.longitude ?? null}
  onPressSeeAll={() => {
    navigation.getParent()?.navigate('NearbyMosques' as never);
  }}
/>

        {/* Raccourcis */}
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>
            Accès rapide
          </Text>

          <Text style={styles.sectionArabic}>
            خدمات التطبيق
          </Text>
        </View>

        <View style={styles.shortcutsGrid}>
          {shortcuts.map(item => (
            <Pressable
              key={item.route}
              style={styles.shortcutCard}
              onPress={() => handleShortcut(item.route)}
            >
              <Text style={styles.shortcutIcon}>
                {item.icon}
              </Text>

              <Text style={styles.shortcutTitle}>
                {item.title}
              </Text>

              <Text style={styles.shortcutArabic}>
                {item.arabic}
              </Text>
            </Pressable>
          ))}
        </View>

        {/* Rappel */}
        <View style={styles.reminderCard}>
          <Text style={styles.reminderArabic}>
            فَاذْكُرُونِي أَذْكُرْكُمْ
          </Text>

          <Text style={styles.reminderTranslation}>
            « Souvenez-vous de Moi, Je Me souviendrai de vous. »
          </Text>

          <Text style={styles.reminderSource}>
            Sourate Al-Baqara, verset 152
          </Text>
        </View>

        {/* Footer */}
        <Text style={styles.footer}>
          NoorMuslim • نور المسلم
        </Text>

      </ScrollView>
    </SafeAreaView>
  );
};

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
    paddingHorizontal: Spacing.md,
    paddingTop: Spacing.md,
    paddingBottom: Spacing.md,
  },

  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: Spacing.lg,
  },

  appName: {
    fontSize: 25,
    fontWeight: '700',
    color: Colors.primary,
  },

  greeting: {
    fontSize: 16,
    fontWeight: '600',
    color: Colors.text,
    marginTop: 5,
  },

  date: {
    fontSize: 12,
    color: Colors.textSecondary,
    marginTop: 5,
    textTransform: 'capitalize',
  },

  logo: {
    width: 52,
    height: 52,
    borderRadius: Radius.round,
    backgroundColor: Colors.primaryLight,
    justifyContent: 'center',
    alignItems: 'center',
  },

  logoText: {
    fontSize: 30,
    color: Colors.primary,
  },

  locationCard: {
    backgroundColor: Colors.surface,
    borderRadius: Radius.lg,
    padding: Spacing.md,
    marginBottom: Spacing.md,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },

  locationInfo: {
    flex: 1,
    marginRight: Spacing.sm,
  },

  locationTitle: {
    fontSize: 13,
    color: Colors.textSecondary,
  },

  locationCity: {
    fontSize: 15,
    fontWeight: '700',
    color: Colors.text,
    marginTop: 5,
  },

  coordinates: {
    fontSize: 11,
    color: Colors.textSecondary,
    marginTop: 4,
  },

  locationButton: {
    backgroundColor: Colors.primary,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
    borderRadius: Radius.md,
    minWidth: 95,
    alignItems: 'center',
  },

  locationButtonText: {
    color: Colors.white,
    fontSize: 12,
    fontWeight: '600',
  },

  nextPrayerCard: {
    backgroundColor: Colors.primaryDark,
    borderRadius: Radius.xl,
    padding: Spacing.lg,
    alignItems: 'center',
    marginBottom: Spacing.md,
  },

  nextPrayerLabel: {
    fontSize: 11,
    fontWeight: '700',
    color: '#D2E9E3',
    letterSpacing: 1.5,
  },

  nextPrayerName: {
    fontSize: 34,
    fontWeight: '700',
    color: Colors.white,
    marginTop: Spacing.md,
  },

  nextPrayerFrench: {
    fontSize: 15,
    color: '#D2E9E3',
    marginTop: 3,
  },

  nextPrayerTime: {
    fontSize: 32,
    fontWeight: '700',
    color: Colors.secondary,
    marginTop: Spacing.sm,
  },

  countdownContainer: {
    marginTop: Spacing.md,
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.sm,
    backgroundColor: 'rgba(255,255,255,0.12)',
    borderRadius: Radius.md,
    alignItems: 'center',
  },

  countdownLabel: {
    fontSize: 11,
    color: '#D2E9E3',
  },

  countdown: {
    fontSize: 22,
    fontWeight: '700',
    color: Colors.white,
    marginTop: 4,
  },

  emptyText: {
    color: Colors.white,
    fontSize: 13,
    textAlign: 'center',
    marginTop: Spacing.md,
    lineHeight: 21,
  },

  hijriCard: {
    backgroundColor: Colors.secondaryLight,
    borderRadius: Radius.lg,
    padding: Spacing.md,
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: Spacing.lg,
  },

  hijriIcon: {
    fontSize: 28,
    marginRight: Spacing.md,
  },

  hijriInfo: {
    flex: 1,
  },

  hijriTitle: {
    fontSize: 12,
    color: Colors.textSecondary,
  },

  hijriDate: {
    fontSize: 15,
    fontWeight: '700',
    color: Colors.text,
    marginTop: 4,
  },

  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: Spacing.sm,
    marginTop: Spacing.sm,
  },

  sectionTitle: {
    fontSize: 17,
    fontWeight: '700',
    color: Colors.text,
  },

  sectionArabic: {
    fontSize: 13,
    color: Colors.primary,
  },

  prayerList: {
    backgroundColor: Colors.surface,
    borderRadius: Radius.lg,
    paddingHorizontal: Spacing.md,
    marginBottom: Spacing.lg,
  },

  prayerItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: Spacing.md,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: Colors.border,
  },

  prayerItemActive: {
    backgroundColor: Colors.primaryLight,
    marginHorizontal: -Spacing.md,
    paddingHorizontal: Spacing.md,
    borderRadius: Radius.md,
  },

  prayerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
  },

  prayerIcon: {
    fontSize: 22,
    marginRight: Spacing.md,
  },

  prayerName: {
    fontSize: 14,
    fontWeight: '600',
    color: Colors.text,
  },

  prayerArabic: {
    fontSize: 12,
    color: Colors.textSecondary,
    marginTop: 3,
  },

  prayerTime: {
    fontSize: 16,
    fontWeight: '700',
    color: Colors.text,
  },

  activeText: {
    color: Colors.primary,
  },

  shortcutsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    marginBottom: Spacing.lg,
  },

  shortcutCard: {
    width: '48%',
    backgroundColor: Colors.surface,
    borderRadius: Radius.lg,
    padding: Spacing.md,
    alignItems: 'center',
    marginBottom: Spacing.md,
  },

  shortcutIcon: {
    fontSize: 30,
    marginBottom: Spacing.sm,
  },

  shortcutTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: Colors.text,
  },

  shortcutArabic: {
    fontSize: 13,
    color: Colors.primary,
    marginTop: 4,
  },

  reminderCard: {
    backgroundColor: Colors.primaryLight,
    borderRadius: Radius.lg,
    padding: Spacing.lg,
    alignItems: 'center',
  },

  reminderArabic: {
    fontSize: 23,
    fontWeight: '700',
    color: Colors.primaryDark,
    textAlign: 'center',
  },

  reminderTranslation: {
    fontSize: 13,
    color: Colors.text,
    textAlign: 'center',
    marginTop: Spacing.md,
    lineHeight: 21,
  },

  reminderSource: {
    fontSize: 11,
    color: Colors.textSecondary,
    marginTop: Spacing.sm,
  },

  footer: {
    textAlign: 'center',
    color: Colors.textSecondary,
    fontSize: 11,
    marginTop: Spacing.lg,
  },
});

export default HomeScreen;
