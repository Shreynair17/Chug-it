import { useEffect } from 'react';
import * as SplashScreen from 'expo-splash-screen';
import { useFonts, DMSans_400Regular, DMSans_500Medium, DMSans_700Bold } from '@expo-google-fonts/dm-sans';

SplashScreen.preventAutoHideAsync();

export function useAppFonts() {
  const [fontsLoaded, fontError] = useFonts({ DMSans_400Regular, DMSans_500Medium, DMSans_700Bold });
  useEffect(() => {
    if (fontsLoaded || fontError) { SplashScreen.hideAsync(); }
  }, [fontsLoaded, fontError]);
  return { fontsLoaded, fontError };
}
