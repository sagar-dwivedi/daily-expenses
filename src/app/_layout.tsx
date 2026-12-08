// One import per weight: the package root pulls in all 18 font files, about 6 MB the app never uses.
import { Inter_400Regular } from '@expo-google-fonts/inter/400Regular';
import { Inter_600SemiBold } from '@expo-google-fonts/inter/600SemiBold';
import { Inter_700Bold } from '@expo-google-fonts/inter/700Bold';
import { useFonts } from '@expo-google-fonts/inter/useFonts';
import { DarkTheme, Stack, ThemeProvider } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { SQLiteProvider } from 'expo-sqlite';
import { Suspense, useEffect } from 'react';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { migrateDbIfNeeded } from '../db/database';
import { Observe, ObserveRoot } from '../observe';
import { colors, font, space } from '../theme';
import { useBackup } from '../hooks/useBackup';

// React Navigation paints its own background behind sliding screens (light by default), which
// showed as a white flash between screens. Use the app's dark colours for it.
const navigationTheme = {
  ...DarkTheme,
  colors: {
    ...DarkTheme.colors,
    background: colors.background,
    card: colors.background,
    border: colors.border,
    primary: colors.accent,
    text: colors.text,
  },
};

// Keep the native splash up until the app is actually ready to draw.
void SplashScreen.preventAutoHideAsync();

// Per-route timings for Expo Router. This must run once, before any screen mounts.
// Data is sent only from builds made with the production EAS profile (it sets EXPO_PUBLIC_OBSERVE in
// eas.json). Debug builds never dispatch; this also keeps preview and development release builds out
// of the dashboard, so its numbers are real usage.
Observe.configure({
  integrations: { 'expo-router': true },
  dispatchingEnabled: process.env.EXPO_PUBLIC_OBSERVE === '1',
});

SplashScreen.setOptions({ duration: 250, fade: true });

// The main screen hides the splash once today's expenses are on it. This is only a safety net
// so a failed first load can never leave the splash up forever.
function SplashGate() {
  useEffect(() => {
    const timer = setTimeout(() => void SplashScreen.hideAsync(), 3000);
    return () => clearTimeout(timer);
  }, []);
  return null;
}

// Runs the cloud backup for the whole app; it needs the database, so it sits inside the provider.
function Backup() {
  useBackup();
  return null;
}

// Root layout: fonts, gestures, safe areas and the local database wrap every route.
export default function RootLayout() {
  const [fontsLoaded] = useFonts({ Inter_400Regular, Inter_600SemiBold, Inter_700Bold });
  // Fonts usually load within a frame; until then the native splash is still shown.
  if (!fontsLoaded) return null;

  return (
    <ObserveRoot errorBoundaryFallback={<ErrorScreen />}>
      <GestureHandlerRootView style={styles.root}>
        <SafeAreaProvider>
          <Suspense fallback={<LoadingScreen />}>
            <SQLiteProvider databaseName="expenses.db" onInit={migrateDbIfNeeded} useSuspense>
              <SplashGate />
              <Backup />
              <StatusBar style="light" />
              <ThemeProvider value={navigationTheme}>
                <Stack
                  screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.background } }}
                />
              </ThemeProvider>
            </SQLiteProvider>
          </Suspense>
        </SafeAreaProvider>
      </GestureHandlerRootView>
    </ObserveRoot>
  );
}

// Shown instead of a blank screen if rendering throws. Expenses live in the local
// database, so nothing is lost.
function ErrorScreen() {
  return (
    <View style={styles.centered}>
      <Text style={styles.errorTitle}>Something went wrong</Text>
      <Text style={styles.errorBody}>Close and reopen the app. Your expenses are saved on this device.</Text>
    </View>
  );
}

// Shown only if the database is still opening after the splash has been hidden
// (it normally isn't, since the splash stays up until the database is ready).
function LoadingScreen() {
  return (
    <View style={styles.centered}>
      <ActivityIndicator color={colors.accent} />
      <Text style={styles.loading}>Opening your expenses…</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.background },
  centered: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: space.md,
    backgroundColor: colors.background,
  },
  loading: { color: colors.muted, fontSize: 15, fontFamily: font.regular },
  errorTitle: { color: colors.text, fontSize: 18, fontFamily: font.semibold },
  errorBody: {
    color: colors.muted,
    fontSize: 15,
    fontFamily: font.regular,
    textAlign: 'center',
    paddingHorizontal: 32,
  },
});
