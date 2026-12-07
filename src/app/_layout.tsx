import { Inter_400Regular, Inter_600SemiBold, Inter_700Bold, useFonts } from '@expo-google-fonts/inter';
import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { SQLiteProvider } from 'expo-sqlite';
import { Suspense, useEffect } from 'react';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { migrateDbIfNeeded } from '../db/database';
import { colors, font } from '../theme';

// Keep the native splash up until the app is actually ready to draw.
SplashScreen.preventAutoHideAsync();

// Rendered inside the database provider, so it only mounts once the database is
// ready. Hiding the splash here means the user never sees a blank or partial screen.
function SplashGate() {
  useEffect(() => {
    void SplashScreen.hideAsync();
  }, []);
  return null;
}

// Root layout: fonts, gestures, safe areas and the local database wrap every route.
export default function RootLayout() {
  const [fontsLoaded] = useFonts({ Inter_400Regular, Inter_600SemiBold, Inter_700Bold });
  // Fonts usually load within a frame; until then the native splash is still shown.
  if (!fontsLoaded) return null;

  return (
    <GestureHandlerRootView style={styles.root}>
      <SafeAreaProvider>
        <Suspense fallback={<LoadingScreen />}>
          <SQLiteProvider databaseName="expenses.db" onInit={migrateDbIfNeeded} useSuspense>
            <SplashGate />
            <StatusBar style="light" />
            <Stack
              screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.background } }}
            />
          </SQLiteProvider>
        </Suspense>
      </SafeAreaProvider>
    </GestureHandlerRootView>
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
  root: { flex: 1 },
  centered: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
    backgroundColor: colors.background,
  },
  loading: { color: colors.muted, fontSize: 15, fontFamily: font.regular },
});
