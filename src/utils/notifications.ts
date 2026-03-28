import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';
import { NOTIFICATION_TITLE, NOTIFICATION_BODIES } from '../constants/copy';

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert:  true,
    shouldPlaySound:  true,
    shouldSetBadge:   false,
    shouldShowBanner: true,
    shouldShowList:   true,
  }),
});

export async function setupAndroidChannel(): Promise<void> {
  if (Platform.OS !== 'android') return;
  await Notifications.setNotificationChannelAsync('hydration', {
    name: 'Hydration Reminders',
    importance: Notifications.AndroidImportance.DEFAULT,
    vibrationPattern: [0, 200],
    lightColor: '#5BB8E8',
  });
}

export async function requestPermissions(): Promise<boolean> {
  const { status: existing } = await Notifications.getPermissionsAsync();
  if (existing === 'granted') return true;
  const { status } = await Notifications.requestPermissionsAsync({
    ios: { allowAlert: true, allowBadge: false, allowSound: true },
  });
  return status === 'granted';
}

export async function cancelAllNotifications(): Promise<void> {
  await Notifications.cancelAllScheduledNotificationsAsync();
}

function getBody(index: number): string {
  return NOTIFICATION_BODIES[index % NOTIFICATION_BODIES.length];
}

export async function scheduleHourlyNotifications(
  wake: Date,
  sleep: Date
): Promise<void> {
  const wakeHour  = wake.getHours();
  const sleepHour = sleep.getHours();

  if (wakeHour >= sleepHour) {
    console.warn('[notifications] Invalid window — skipping schedule.');
    return;
  }

  await cancelAllNotifications();

  const now        = new Date();
  const MAX_DAYS   = Platform.OS === 'ios' ? 4 : 7;
  const MAX_NOTIFS = 63;

  let scheduled = 0;
  let bodyIndex = 0;

  for (let day = 0; day < MAX_DAYS && scheduled < MAX_NOTIFS; day++) {
    for (let hour = wakeHour; hour < sleepHour && scheduled < MAX_NOTIFS; hour++) {
      const fireDate = new Date(now);
      fireDate.setDate(fireDate.getDate() + day);
      fireDate.setHours(hour, 0, 0, 0);

      if (fireDate <= now) continue;

      await Notifications.scheduleNotificationAsync({
        content: {
          title: NOTIFICATION_TITLE,
          body:  getBody(bodyIndex++),
          sound: true,
        },
        trigger: {
          type: Notifications.SchedulableTriggerInputTypes.DATE,
          date: fireDate,
          channelId: 'hydration',
        },
      });
      scheduled++;
    }
  }
  console.log(`[notifications] Scheduled ${scheduled} notifications.`);
}
