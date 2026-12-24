import { router } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { useEffect, useState } from 'react';
import { AppState, Keyboard, KeyboardAvoidingView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ExpenseForm } from '../components/ExpenseForm';
import { ExpenseHeader } from '../components/ExpenseHeader';
import { ExpenseList } from '../components/ExpenseList';
import { UndoBar } from '../components/UndoBar';
import { bumpDataVersion } from '../db/dataVersion';
import { useAuthUser } from '../hooks/useAuthUser';
import { useDailyReminder } from '../hooks/useDailyReminder';
import { useExpenses } from '../hooks/useExpenses';
import { useSyncFailing } from '../hooks/useSyncFailing';
import { useObserve } from '../observe';
import { colors, space } from '../theme';
import { dayKey, msToNextDay } from '../utils/history';

// Spending and History have no text fields, so close the keyboard as they open rather than leaving it
// covering half the screen. Account is left out: it focuses its own email field.
function openScreen(path: '/stats' | '/history') {
  Keyboard.dismiss();
  router.navigate(path);
}

export default function ExpenseScreen() {
  const insets = useSafeAreaInsets();
  const { markInteractive } = useObserve();
  const [today, setToday] = useState(() => new Date());
  const {
    expenses,
    totalPaise,
    loaded,
    settled,
    lastChange,
    add,
    remove,
    moveToYesterday,
    undo,
    dismissUndo,
  } = useExpenses();
  // Undefined until the stored session is read, null when signed out; the local app never waits on it.
  const user = useAuthUser(loaded);
  // Backup is paused if the last attempt failed.
  const syncFailing = useSyncFailing();
  // Ask for notification permission only once there is a logged day, so the prompt has a reason.
  useDailyReminder(loaded, expenses.length > 0);

  // Reveal the app only once the first load has finished, so "Nothing logged yet" and a zero total
  // never flash first. Time to interactive is marked right after the splash goes, as the Observe
  // guide asks: it is the moment today's expenses are on screen and usable. Only the first call counts.
  useEffect(() => {
    if (!settled) return;
    requestAnimationFrame(() => {
      SplashScreen.hide();
      if (loaded) markInteractive();
    });
  }, [settled, loaded, markInteractive]);

  // Moves "today" on when a new day starts, whether the app is open at midnight (the timer) or comes
  // back the next day (timers don't run in the background). Only when the day really changed, so a
  // quick app switch doesn't reload the list.
  useEffect(() => {
    let day = dayKey(new Date());
    let timer: ReturnType<typeof setTimeout>;
    const check = () => {
      const now = new Date();
      if (dayKey(now) !== day) {
        day = dayKey(now);
        setToday(now);
        bumpDataVersion();
      }
      clearTimeout(timer);
      timer = setTimeout(check, msToNextDay(now) + 100);
    };
    check();
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'active') check();
    });
    return () => {
      clearTimeout(timer);
      subscription.remove();
    };
  }, []);

  return (
    // The system insets sit on this outer view: KeyboardAvoidingView replaces its own bottom padding
    // with the keyboard height, so insets put on it would be lost while the keyboard is closed.
    <View style={[styles.screen, { paddingTop: insets.top + space.md, paddingBottom: insets.bottom }]}>
      <KeyboardAvoidingView
        style={styles.content}
        // Android is edge-to-edge, so the window doesn't resize for the keyboard: it needs padding too.
        behavior="padding"
      >
        <ExpenseHeader
          today={today}
          totalPaise={totalPaise}
          count={expenses.length}
          backupFailing={syncFailing}
          signedIn={user === undefined ? undefined : user !== null}
          accountInitial={user?.email[0]}
          onOpenStats={() => openScreen('/stats')}
          onOpenAccount={() => router.navigate('/account')}
        />
        <ExpenseForm onAdd={add} />
        {/* The undo bar floats over the bottom of this area, so it rises with the keyboard. */}
        <View style={styles.list}>
          <ExpenseList
            expenses={expenses}
            onDelete={remove}
            onMoveToYesterday={moveToYesterday}
            onOpenHistory={() => openScreen('/history')}
          />
          <UndoBar change={lastChange} onUndo={undo} onExpire={dismissUndo} />
        </View>
      </KeyboardAvoidingView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: colors.background,
    paddingHorizontal: space.xl,
  },
  content: { flex: 1 },
  list: { flex: 1, marginTop: space.xl },
});
