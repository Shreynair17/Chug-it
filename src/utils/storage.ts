import AsyncStorage from '@react-native-async-storage/async-storage';

export const KEYS = {
  WAKE_TIME:     '@dw/wakeTime',
  SLEEP_TIME:    '@dw/sleepTime',
  HAS_ONBOARDED: '@dw/hasOnboarded',
};

export async function getWakeTime(): Promise<Date | null> {
  const v = await AsyncStorage.getItem(KEYS.WAKE_TIME);
  return v ? new Date(v) : null;
}
export async function getSleepTime(): Promise<Date | null> {
  const v = await AsyncStorage.getItem(KEYS.SLEEP_TIME);
  return v ? new Date(v) : null;
}
export async function setSchedule(wake: Date, sleep: Date): Promise<void> {
  await AsyncStorage.multiSet([
    [KEYS.WAKE_TIME,  wake.toISOString()],
    [KEYS.SLEEP_TIME, sleep.toISOString()],
  ]);
}
export async function hasOnboarded(): Promise<boolean> {
  const v = await AsyncStorage.getItem(KEYS.HAS_ONBOARDED);
  return v === 'true';
}
export async function markOnboarded(): Promise<void> {
  await AsyncStorage.setItem(KEYS.HAS_ONBOARDED, 'true');
}
export async function clearAll(): Promise<void> {
  await AsyncStorage.multiRemove(Object.values(KEYS));
}

export const LAST_DRINK_KEY = '@dw/lastDrinkTime';

export async function getLastDrinkTime(): Promise<Date | null> {
  const v = await AsyncStorage.getItem(LAST_DRINK_KEY);
  return v ? new Date(v) : null;
}

export async function setLastDrinkTime(date: Date): Promise<void> {
  await AsyncStorage.setItem(LAST_DRINK_KEY, date.toISOString());
}
