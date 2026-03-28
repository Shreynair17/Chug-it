import React, { useEffect } from 'react';
import { StatusBar } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import RootNavigator from './src/navigation/RootNavigator';
import { useAppFonts } from './src/hooks/useAppFonts';
import { Colors } from './src/constants/theme';
import { getWakeTime, getSleepTime } from './src/utils/storage';
import {
  setupAndroidChannel,
  requestPermissions,
  scheduleHourlyNotifications,
} from './src/utils/notifications';

export default function App() {
  const { fontsLoaded, fontError } = useAppFonts();

  useEffect(() => {
    (async () => {
      await setupAndroidChannel();
      const granted = await requestPermissions();
      if (!granted) {
        console.warn('[App] Notification permission denied.');
        return;
      }
      const [wake, sleep] = await Promise.all([getWakeTime(), getSleepTime()]);
      if (wake && sleep) {
        await scheduleHourlyNotifications(wake, sleep);
      }
    })();
  }, []);

  if (!fontsLoaded && !fontError) return null;

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SafeAreaProvider>
        <StatusBar barStyle="light-content" backgroundColor={Colors.background} />
        <RootNavigator />
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}
