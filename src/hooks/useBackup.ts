import { useSQLiteContext } from 'expo-sqlite';
import { useEffect, useState } from 'react';
import { AppState } from 'react-native';

import { useDataVersion } from '../db/dataVersion';
import { restoreExpenses, syncPendingExpenses } from '../db/sync';
import { useAuthUser } from './useAuthUser';

// Keeps the cloud copy in step for the whole app, whichever screen is open. Mounted once at the
// root. Does nothing while signed out, and waits a moment after launch so loading the
// Supabase client never competes with first paint.
export function useBackup() {
  const db = useSQLiteContext();
  const [ready, setReady] = useState(false);
  useEffect(() => {
    const timer = setTimeout(() => setReady(true), 300);
    return () => clearTimeout(timer);
  }, []);

  const userId = useAuthUser(ready)?.id;
  const version = useDataVersion();

  // Any local change (or arrival of restored rows) is pushed straight away; failures retry next time.
  useEffect(() => {
    if (userId) void syncPendingExpenses(db, userId);
  }, [db, userId, version]);

  // On sign-in and each return to the foreground: push, then pull what other devices changed.
  useEffect(() => {
    if (!userId) return;
    const run = () => void syncPendingExpenses(db, userId).then(() => restoreExpenses(db, userId));
    run();
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'active') run();
    });
    return () => subscription.remove();
  }, [db, userId]);
}
