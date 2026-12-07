import { StatusBar } from 'expo-status-bar';
import { SQLiteProvider } from 'expo-sqlite';
import { Suspense } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { migrateDbIfNeeded } from './src/db/database';

export default function App() {
  return (
    <Suspense
      fallback={
        <View style={styles.container}>
          <Text>Loading...</Text>
        </View>
      }
    >
      <SQLiteProvider databaseName="expenses.db" onInit={migrateDbIfNeeded} useSuspense>
        <View style={styles.container}>
          <Text>Expense Tracker</Text>
          <StatusBar style="auto" />
        </View>
      </SQLiteProvider>
    </Suspense>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#fff',
    alignItems: 'center',
    justifyContent: 'center',
  },
});
