import { DarkTheme, DefaultTheme, Stack, ThemeProvider } from 'expo-router';
import { useFonts } from 'expo-font';
import * as SplashScreen from 'expo-splash-screen';
import { SQLiteProvider } from 'expo-sqlite';
import { StatusBar } from 'expo-status-bar';
import * as SystemUI from 'expo-system-ui';
import * as Updates from 'expo-updates';
import { Suspense, useEffect } from 'react';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';

import { migrateDbIfNeeded } from '../db/database';
import { Observe, ObserveRoot } from '../observe';
import { useBackup } from '../hooks/useBackup';
import { space, themed, type, useColors, useIsDark } from '../theme';

// A link straight to a lesson or the account still gets the tabs behind it.
export const unstable_settings = { anchor: '(tabs)' };

// Keep the native splash up until the app is actually ready to draw.
void SplashScreen.preventAutoHideAsync();

// Per-route timings for Expo Router. This must run once, before any screen mounts.
// Data is sent only from production builds, and from OTA updates published to that channel. The
// channel is read at run time (it comes from the build profile in eas.json), not from an environment
// variable: an update is bundled outside the build, so a variable would silently switch this off.
// Debug, development and preview builds never dispatch, so the dashboard's numbers are real usage.
Observe.configure({
  integrations: { 'expo-router': true },
  dispatchingEnabled: Updates.channel === 'production',
});

SplashScreen.setOptions({ duration: 250, fade: true });

// Runs the cloud backup for the whole app; it needs the database, so it sits inside the provider.
function Backup() {
  useBackup();
  return null;
}

// Expo Go can't have fonts built in, so development loads them here. Left out of production bundles.
const devFonts: Record<string, number> = __DEV__
  ? {
      Inter_400Regular: require('../../assets/fonts/Inter_400Regular.ttf'),
      Inter_600SemiBold: require('../../assets/fonts/Inter_600SemiBold.ttf'),
      InterDisplay_400Regular: require('../../assets/fonts/InterDisplay_400Regular.ttf'),
      InterDisplay_600SemiBold: require('../../assets/fonts/InterDisplay_600SemiBold.ttf'),
    }
  : {};

// Root layout: gestures and the local database wrap every route. Expo Router already provides the
// safe-area context, and the Inter fonts are embedded at build time by the expo-font plugin
// (app.json), so they are ready on the first frame.
export default function RootLayout() {
  const styles = useStyles();
  const [fontsReady, fontsFailed] = useFonts(devFonts); // ready at once in production, where it is empty
  const colors = useColors();
  const isDark = useIsDark();
  // React Navigation paints its own background behind sliding screens; without this it flashes.
  const base = isDark ? DarkTheme : DefaultTheme;
  const navigationTheme = {
    ...base,
    colors: {
      ...base.colors,
      background: colors.background,
      card: colors.background,
      border: colors.border,
      primary: colors.accent,
      text: colors.text,
    },
  };
  // So does the native window behind everything.
  useEffect(() => {
    SystemUI.setBackgroundColorAsync(colors.background).catch((e) => Observe.reportError(e));
  }, [colors.background]);

  // The main screen hides the splash once today's expenses are on it. This is only a safety net, so a
  // database or render failure can never leave the splash covering the app (or its error screen).
  useEffect(() => {
    const timer = setTimeout(() => SplashScreen.hide(), 3000);
    return () => clearTimeout(timer);
  }, []);

  if (!fontsReady && !fontsFailed) return null; // the splash is still up

  return (
    <>
      {/* Outside the error boundary and the database, so the status bar matches the loading and error
          screens too. */}
      <StatusBar style="auto" />
      <ObserveRoot errorBoundaryFallback={<ErrorScreen />}>
        <GestureHandlerRootView style={styles.root}>
          <Suspense fallback={<LoadingScreen />}>
            <SQLiteProvider databaseName="expenses.db" onInit={migrateDbIfNeeded} useSuspense>
              <Backup />
              <ThemeProvider value={navigationTheme}>
                <Stack
                  screenOptions={{
                    headerShown: false,
                    contentStyle: { backgroundColor: colors.background },
                    animation: 'ios_from_right',
                  }}
                />
              </ThemeProvider>
            </SQLiteProvider>
          </Suspense>
        </GestureHandlerRootView>
      </ObserveRoot>
    </>
  );
}

// Shown instead of a blank screen if rendering throws. Expenses live in the local
// database, so nothing is lost.
function ErrorScreen() {
  const styles = useStyles();
  return (
    <View style={styles.centered} accessibilityRole="alert">
      <Text style={styles.errorTitle}>Something went wrong</Text>
      <Text style={styles.errorBody}>Close and reopen the app. Your expenses are saved on this device.</Text>
    </View>
  );
}

// Shown only if the database is still opening after the splash has been hidden
// (it normally isn't, since the splash stays up until the database is ready).
function LoadingScreen() {
  const styles = useStyles();
  const colors = useColors();
  return (
    <View style={styles.centered}>
      <ActivityIndicator color={colors.accent} />
      <Text style={styles.loading}>Opening your expenses…</Text>
    </View>
  );
}

const useStyles = themed((colors) =>
  StyleSheet.create({
    root: { flex: 1, backgroundColor: colors.background },
    centered: {
      flex: 1,
      alignItems: 'center',
      justifyContent: 'center',
      gap: space.md,
      backgroundColor: colors.background,
    },
    loading: { ...type.body, color: colors.muted },
    errorTitle: { ...type.headline, color: colors.text },
    errorBody: { ...type.body, color: colors.muted, textAlign: 'center', paddingHorizontal: space.xxl },
  }),
);
