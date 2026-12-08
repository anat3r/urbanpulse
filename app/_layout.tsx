import { useFonts } from 'expo-font';
import { DarkTheme, DefaultTheme, Stack, ThemeProvider } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { useEffect, useState } from 'react';
import 'react-native-reanimated';

import { useColorScheme } from '@/components/useColorScheme';
import { SqliteThemePreferenceStorage } from '@/src/infrastructure/storage/SqliteThemePreferenceStorage';
import { darkPalette, lightPalette } from '@/src/presentation/theme';
import { applyThemePreference, ThemePreferenceProvider, type ThemePreference } from '@/src/presentation/themePreference';

export {
  // Catch any errors thrown by the Layout component.
  ErrorBoundary,
} from 'expo-router';

export const unstable_settings = {
  anchor: '(tabs)',
};

// Prevent the splash screen from auto-hiding before asset loading is complete.
SplashScreen.preventAutoHideAsync();

const themePreferenceStorage = new SqliteThemePreferenceStorage();

export default function RootLayout() {
  const [themePreference, setThemePreference] = useState<ThemePreference | null>(null);
  const [loaded, error] = useFonts({
    SpaceMono: require('../assets/fonts/SpaceMono-Regular.ttf'),
  });

  // Expo Router uses Error Boundaries to catch errors in the navigation tree.
  useEffect(() => {
    if (error) throw error;
  }, [error]);

  useEffect(() => {
    let active = true;
    themePreferenceStorage.load().then((value) => {
      if (!active) return;
      applyThemePreference(value);
      setThemePreference(value);
    }).catch(() => {
      if (!active) return;
      applyThemePreference('system');
      setThemePreference('system');
    });
    return () => { active = false; };
  }, []);

  useEffect(() => {
    if (loaded && themePreference !== null) {
      SplashScreen.hideAsync();
    }
  }, [loaded, themePreference]);

  if (!loaded || themePreference === null) {
    return null;
  }

  return (
    <ThemePreferenceProvider initialPreference={themePreference} storage={themePreferenceStorage}>
      <RootLayoutNav />
    </ThemePreferenceProvider>
  );
}

function RootLayoutNav() {
  const colorScheme = useColorScheme();
  const isDark = colorScheme === 'dark';
  const palette = isDark ? darkPalette : lightPalette;
  const baseTheme = isDark ? DarkTheme : DefaultTheme;
  const theme = {
    ...baseTheme,
    colors: {
      ...baseTheme.colors,
      primary: palette.accent,
      background: palette.background,
      card: palette.surface,
      text: palette.text,
      border: palette.border,
    },
  };

  return (
    <ThemeProvider value={theme}>
      <Stack screenOptions={{ headerBackTitle: 'Wróć', headerTransparent: false }}>
        <Stack.Screen name="(tabs)" options={{ headerShown: false, title: 'Odjazdy' }} />
        <Stack.Screen name="auth" options={{ title: 'Konto' }} />
        <Stack.Screen name="favorites" options={{ title: 'Ulubione' }} />
        <Stack.Screen name="report" options={{ title: 'Zgłoś incydent', presentation: 'modal' }} />
      </Stack>
    </ThemeProvider>
  );
}
