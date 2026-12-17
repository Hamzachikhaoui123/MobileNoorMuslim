
import notifee, {
  AndroidImportance,
  AndroidNotificationSetting,
  AuthorizationStatus,
  TimestampTrigger,
  TriggerType,
} from '@notifee/react-native';

import {Platform} from 'react-native';
import PrayerService, {PrayerDay} from './prayerService';

export type PrayerKey =
  | 'Fajr'
  | 'Dhuhr'
  | 'Asr'
  | 'Maghrib'
  | 'Isha';

type EnabledPrayers = Partial<Record<PrayerKey, boolean>>;

const CHANNEL_ID = 'noormuslim-prayer-adhan-v1';
const NOTIFICATION_PREFIX = 'prayer-';
const DAYS_TO_SCHEDULE = 7;

const PRAYERS: {
  key: PrayerKey;
  arabicName: string;
}[] = [
  {key: 'Fajr', arabicName: 'الفجر'},
  {key: 'Dhuhr', arabicName: 'الظهر'},
  {key: 'Asr', arabicName: 'العصر'},
  {key: 'Maghrib', arabicName: 'المغرب'},
  {key: 'Isha', arabicName: 'العشاء'},
];

class PrayerNotificationService {
  /**
   * Demander l'autorisation des notifications.
   */
  static async requestNotificationPermission(): Promise<boolean> {
    const settings = await notifee.requestPermission();

    return (
      settings.authorizationStatus === AuthorizationStatus.AUTHORIZED ||
      settings.authorizationStatus === AuthorizationStatus.PROVISIONAL
    );
  }

  /**
   * Vérifier l'autorisation des alarmes exactes sur Android.
   */
  static async hasExactAlarmPermission(): Promise<boolean> {
    if (Platform.OS !== 'android') {
      return true;
    }

    const settings = await notifee.getNotificationSettings();

    return (
      settings.android.alarm === AndroidNotificationSetting.ENABLED
    );
  }

  /**
   * Ouvrir les paramètres Android des alarmes exactes.
   * À appeler après une action de l'utilisateur.
   */
  static async openExactAlarmSettings(): Promise<void> {
    if (Platform.OS === 'android') {
      await notifee.openAlarmPermissionSettings();
    }
  }

  /**
   * Créer le canal de notification.
   */
  static async createPrayerChannel(): Promise<string> {
    return notifee.createChannel({
      id: CHANNEL_ID,
      name: 'Adhan et horaires de prière',
      importance: AndroidImportance.HIGH,
      sound:
        Platform.OS === 'android' ? 'adhan_default' : undefined,
      vibration: true,
    });
  }

  /**
   * Convertir HH:mm en Date locale.
   */
  private static createPrayerDate(
    date: Date,
    time: string,
  ): Date | null {
    const match = time.match(/^(\d{1,2}):(\d{2})$/);

    if (!match) {
      return null;
    }

    const hours = Number(match[1]);
    const minutes = Number(match[2]);

    if (
      hours < 0 ||
      hours > 23 ||
      minutes < 0 ||
      minutes > 59
    ) {
      return null;
    }

    const result = new Date(date);

    result.setHours(hours, minutes, 0, 0);

    return result;
  }

  /**
   * Formater une date pour identifier une notification.
   */
  private static getDateKey(date: Date): string {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');

    return `${year}${month}${day}`;
  }

  /**
   * Programmer les notifications des cinq prières
   * pour les sept prochains jours.
   */
  static async schedulePrayerNotifications(
    latitude: number,
    longitude: number,
    enabledPrayers: EnabledPrayers = {},
  ): Promise<number> {
    const notificationsGranted =
      await this.requestNotificationPermission();

    if (!notificationsGranted) {
      throw new Error(
        'Autorisation des notifications refusée.',
      );
    }

    const exactAlarmGranted =
      await this.hasExactAlarmPermission();

    if (!exactAlarmGranted) {
      throw new Error(
        'Autorise les alarmes exactes dans les paramètres Android.',
      );
    }

    const channelId = await this.createPrayerChannel();

    const now = new Date();

    const notifications: {
      id: string;
      prayer: PrayerKey;
      arabicName: string;
      time: string;
      timestamp: number;
      dateKey: string;
    }[] = [];

    // Récupérer les horaires des sept prochains jours.
    for (let dayOffset = 0; dayOffset < DAYS_TO_SCHEDULE; dayOffset++) {
      const date = new Date(now);
      date.setDate(now.getDate() + dayOffset);

      const prayerDay: PrayerDay =
        await PrayerService.getPrayerTimes(
          latitude,
          longitude,
          date,
        );

      for (const prayer of PRAYERS) {
        if (enabledPrayers[prayer.key] === false) {
          continue;
        }

        const time = prayerDay.timings[prayer.key];

        const prayerDate = this.createPrayerDate(date, time);

        if (!prayerDate || prayerDate.getTime() <= now.getTime()) {
          continue;
        }

        const dateKey = this.getDateKey(date);

        notifications.push({
          id: `${NOTIFICATION_PREFIX}${prayer.key}-${dateKey}`,
          prayer: prayer.key,
          arabicName: prayer.arabicName,
          time,
          timestamp: prayerDate.getTime(),
          dateKey,
        });
      }
    }

    // Supprimer uniquement les anciennes notifications de prière.
    const existingIds = await notifee.getTriggerNotificationIds();

    const prayerNotificationIds = existingIds.filter(id =>
      id.startsWith(NOTIFICATION_PREFIX),
    );

    if (prayerNotificationIds.length > 0) {
      await notifee.cancelTriggerNotifications(
        prayerNotificationIds,
      );
    }

    // Programmer les nouvelles notifications.
    for (const item of notifications) {
      const trigger: TimestampTrigger = {
        type: TriggerType.TIMESTAMP,
        timestamp: item.timestamp,
        ...(Platform.OS === 'android'
          ? {
              alarmManager: {
                allowWhileIdle: true,
              },
            }
          : {}),
      };

      await notifee.createTriggerNotification(
        {
          id: item.id,
          title: 'حان الآن وقت الصلاة',
          body: `صلاة ${item.arabicName} - ${item.time}`,
          data: {
            prayer: item.prayer,
            date: item.dateKey,
          },
          android: {
            channelId,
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
    }

    return notifications.length;
  }

  /**
   * Annuler uniquement les notifications de prière.
   */
  static async cancelPrayerNotifications(): Promise<void> {
    const ids = await notifee.getTriggerNotificationIds();

    const prayerIds = ids.filter(id =>
      id.startsWith(NOTIFICATION_PREFIX),
    );

    if (prayerIds.length > 0) {
      await notifee.cancelTriggerNotifications(prayerIds);
    }
  }
}

export default PrayerNotificationService;
