
import notifee, {
  AndroidImportance,
  AndroidNotificationSetting,
  AuthorizationStatus,
  TimestampTrigger,
  TriggerType,
} from '@notifee/react-native';

import {Platform} from 'react-native';
import PrayerService from './prayerService';
export type PrayerKey =
  | 'Fajr'
  | 'Dhuhr'
  | 'Asr'
  | 'Maghrib'
  | 'Isha';

export type EnabledPrayers = Partial<Record<PrayerKey, boolean>>;

interface PrayerConfig {
  key: PrayerKey;
  arabicName: string;
}

const PRAYERS: PrayerConfig[] = [
  {key: 'Fajr', arabicName: 'الفجر'},
  {key: 'Dhuhr', arabicName: 'الظهر'},
  {key: 'Asr', arabicName: 'العصر'},
  {key: 'Maghrib', arabicName: 'المغرب'},
  {key: 'Isha', arabicName: 'العشاء'},
];

const CHANNEL_ID = 'noormuslim-prayer-adhan-v1';
const NOTIFICATION_PREFIX = 'prayer-';

const DAYS_TO_SCHEDULE = 7;
const MAX_RETRIES = 3;

class PrayerNotificationService {
  /**
   * Vérifier et demander la permission des notifications.
   */
  static async requestNotificationPermission(): Promise<boolean> {
    try {
      const settings = await notifee.requestPermission();

      const authorized =
        settings.authorizationStatus === AuthorizationStatus.AUTHORIZED ||
        settings.authorizationStatus === AuthorizationStatus.PROVISIONAL;



      return authorized;
    } catch (error) {
      console.error(
        '❌ Erreur permission notifications:',
        error,
      );

      return false;
    }
  }

  /**
   * Vérifier la permission des alarmes exactes Android.
   */
  static async hasExactAlarmPermission(): Promise<boolean> {
    if (Platform.OS !== 'android') {
      return true;
    }

    try {
      const settings = await notifee.getNotificationSettings();



      return (
        settings.android?.alarm === AndroidNotificationSetting.ENABLED
      );
    } catch (error) {
      console.error(
        '❌ Erreur vérification alarmes exactes:',
        error,
      );

      return false;
    }
  }

  /**
   * Ouvrir les paramètres Android des alarmes exactes.
   */
  static async openExactAlarmSettings(): Promise<void> {
    if (Platform.OS !== 'android') {
      return;
    }

    try {
      await notifee.openAlarmPermissionSettings();
    } catch (error) {
      console.error(
        '❌ Impossible d' + "'" + 'ouvrir les paramètres des alarmes:',
        error,
      );
    }
  }

  /**
   * Créer le canal Android pour les notifications Adhan.
   */
  static async createPrayerChannel(): Promise<void> {
    if (Platform.OS !== 'android') {
      return;
    }

    await notifee.createChannel({
      id: CHANNEL_ID,
      name: 'Adhan et horaires de prière',
      importance: AndroidImportance.HIGH,
      sound: 'adhan_default',
      vibration: true,
    });

  
  }

  /**
   * Transformer une date et une heure HH:mm en date locale.
   */
  static createPrayerDate(date: Date, time: string): Date {
    const cleanTime = time.trim().split(' ')[0];

    const match = /^(\d{1,2}):(\d{2})$/.exec(cleanTime);

    if (!match) {
      throw new Error(`Heure de prière invalide : ${time}`);
    }

    const hours = Number(match[1]);
    const minutes = Number(match[2]);

    if (
      hours < 0 ||
      hours > 23 ||
      minutes < 0 ||
      minutes > 59
    ) {
      throw new Error(`Heure de prière invalide : ${time}`);
    }

    const prayerDate = new Date(date);

    prayerDate.setHours(hours, minutes, 0, 0);

    return prayerDate;
  }

  /**
   * Générer une clé de date au format YYYY-MM-DD.
   */
  static getDateKey(date: Date): string {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');

    return `${year}-${month}-${day}`;
  }

  /**
   * Attendre avant une nouvelle tentative.
   */
  private static delay(milliseconds: number): Promise<void> {
    return new Promise(resolve => {
      setTimeout(resolve, milliseconds);
    });
  }

  /**
   * Récupérer les horaires avec plusieurs tentatives.
   * Utile en cas d'erreur temporaire HTTP 503 d'Aladhan.
   */
  private static async getPrayerTimesWithRetry(
    latitude: number,
    longitude: number,
    date: Date,
  ) {
    for (let attempt = 1; attempt <= MAX_RETRIES; attempt++) {
      try {
 

        return await PrayerService.getPrayerTimes(
          latitude,
          longitude,
          date,
        );
      } catch (error) {
        console.warn(
          `⚠️ Échec Aladhan ${this.getDateKey(date)} - tentative ${attempt}:`,
          error,
        );

        if (attempt === MAX_RETRIES) {
          throw error;
        }

        await this.delay(1500 * attempt);
      }
    }

    throw new Error('Impossible de récupérer les horaires de prière.');
  }

  /**
   * Programmer les notifications des cinq prières sur sept jours.
   */
  static async schedulePrayerNotifications(
    latitude: number,
    longitude: number,
    enabledPrayers: EnabledPrayers = {},
  ): Promise<number> {

    if (
      !Number.isFinite(latitude) ||
      !Number.isFinite(longitude) ||
      latitude < -90 ||
      latitude > 90 ||
      longitude < -180 ||
      longitude > 180
    ) {
      throw new Error('Coordonnées GPS invalides.');
    }

    // 1. Vérifier les permissions.
    const hasPermission =
      await this.requestNotificationPermission();

    if (!hasPermission) {
      throw new Error(
        'Autorisation des notifications refusée.',
      );
    }

    // 2. Vérifier les alarmes exactes Android.
    const hasExactAlarm =
      await this.hasExactAlarmPermission();

    if (!hasExactAlarm) {
      throw new Error(
        'Autorise les alarmes exactes dans les paramètres Android.',
      );
    }

    // 3. Créer le canal.
    await this.createPrayerChannel();

    const now = Date.now();

    let scheduledCount = 0;

    // Identifiants souhaités pour les jours récupérés.
    const desiredNotificationIds = new Set<string>();

    // Dates pour lesquelles les horaires ont été récupérés.
    const successfullyFetchedDates = new Set<string>();

    // 4. Récupérer les horaires jour par jour.
    for (let dayOffset = 0; dayOffset < DAYS_TO_SCHEDULE; dayOffset++) {
      const date = new Date();

      date.setDate(date.getDate() + dayOffset);

      const dateKey = this.getDateKey(date);

      try {
        const prayerDay = await this.getPrayerTimesWithRetry(
          latitude,
          longitude,
          date,
        );

        successfullyFetchedDates.add(dateKey);



        // 5. Programmer les cinq prières.
        for (const prayer of PRAYERS) {
          try {
            // Par défaut, toutes les prières sont activées.
            if (enabledPrayers[prayer.key] === false) {
              continue;
            }

            const time = prayerDay.timings[prayer.key];

            if (!time || time === '--:--') {
              console.warn(
                `⚠️ Horaire indisponible : ${prayer.key} (${dateKey})`,
              );

              continue;
            }

            const triggerDate = this.createPrayerDate(
              date,
              time,
            );

            // Ne pas programmer une prière déjà passée.
            if (triggerDate.getTime() <= now) {
              continue;
            }

            const notificationId =
              `${NOTIFICATION_PREFIX}${prayer.key}-${dateKey}`;

            desiredNotificationIds.add(notificationId);

            const trigger: TimestampTrigger = {
              type: TriggerType.TIMESTAMP,
              timestamp: triggerDate.getTime(),
              alarmManager: {
                allowWhileIdle: true,
              },
            };

            await notifee.createTriggerNotification(
              {
                id: notificationId,

                title: 'حان الآن وقت الصلاة',

                body: `صلاة ${prayer.arabicName} - ${time}`,

                data: {
                  prayer: prayer.key,
                  date: dateKey,
                  time,
                },

                android: {
                  channelId: CHANNEL_ID,
                  importance: AndroidImportance.HIGH,
                  smallIcon: 'ic_launcher',
                  pressAction: {
                    id: 'default',
                  },
                },

                ios: {
                  sound: 'default',
                },
              },
              trigger,
            );

            scheduledCount++;

         
          } catch (prayerError) {
            console.error(
              `❌ Erreur programmation ${prayer.key} (${dateKey}):`,
              prayerError,
            );
          }
        }
      } catch (dayError) {
        console.warn(
          `⚠️ Journée ignorée : ${dateKey}. Les autres jours continuent.`,
          dayError,
        );
      }
    }

    // 6. Nettoyer les anciennes notifications uniquement
    // pour les journées dont les horaires ont été récupérés.
    //
    // Les notifications des journées indisponibles sont conservées.
    try {
      const existingIds =
        await notifee.getTriggerNotificationIds();

      const obsoleteIds = existingIds.filter(id => {
        if (!id.startsWith(NOTIFICATION_PREFIX)) {
          return false;
        }

        const belongsToFetchedDate = Array.from(
          successfullyFetchedDates,
        ).some(dateKey => id.endsWith(`-${dateKey}`));

        if (!belongsToFetchedDate) {
          return false;
        }

        return !desiredNotificationIds.has(id);
      });

      if (obsoleteIds.length > 0) {
        await notifee.cancelTriggerNotifications(obsoleteIds);


      }
    } catch (cleanupError) {
      console.error(
        '⚠️ Erreur nettoyage anciennes notifications:',
        cleanupError,
      );
    }



    return scheduledCount;
  }

  /**
   * Annuler toutes les notifications Adhan programmées.
   */
  static async cancelPrayerNotifications(): Promise<void> {
    try {
      const existingIds =
        await notifee.getTriggerNotificationIds();

      const prayerNotificationIds = existingIds.filter(id =>
        id.startsWith(NOTIFICATION_PREFIX),
      );

      if (prayerNotificationIds.length > 0) {
        await notifee.cancelTriggerNotifications(
          prayerNotificationIds,
        );
      }


    } catch (error) {
      console.error(
        '❌ Erreur annulation notifications Adhan:',
        error,
      );

      throw error;
    }
  }
}

export default PrayerNotificationService;
