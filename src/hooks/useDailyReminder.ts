import { useEffect } from 'react';

import { Observe } from '../observe';

export const REMINDER_ID = 'daily-log-reminder';
export const REMINDER_HOUR = 23;

// Schedules a local reminder every day at 11 pm: no server, token or network involved. Run on every
// launch on purpose: scheduling with the same id overwrites the stored request and its alarm, so
// repeating is harmless and also restores the alarm if the system dropped it (a force-stop clears
// alarms; a reboot is handled by the library itself). Asks for permission only when `mayAsk` (the
// user has logged something, so the prompt arrives when a reminder makes sense) and while Android
// still offers it; if declined the reminder is simply off, and the system settings can turn it on.
// Without the exact-alarm permission Android delivers it a few minutes late at worst.
export async function scheduleDailyReminder({ mayAsk }: { mayAsk: boolean }): Promise<void> {
  // eslint-disable-next-line @typescript-eslint/no-require-imports -- deliberately lazy, off the startup path
  const Notifications = require('expo-notifications') as typeof import('expo-notifications');

  // Android 13+ only shows the permission prompt once a channel exists.
  await Notifications.setNotificationChannelAsync('reminders', {
    name: 'Daily reminder',
    importance: Notifications.AndroidImportance.DEFAULT,
  });
  const current = await Notifications.getPermissionsAsync();
  const granted =
    current.granted ||
    (mayAsk && current.canAskAgain && (await Notifications.requestPermissionsAsync()).granted);
  if (!granted) return;

  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldShowBanner: true,
      shouldShowList: true,
      shouldPlaySound: false,
      shouldSetBadge: false,
    }),
  });
  await Notifications.scheduleNotificationAsync({
    identifier: REMINDER_ID,
    content: { title: "Log today's spending", body: "Add anything you haven't logged yet." },
    trigger: {
      type: Notifications.SchedulableTriggerInputTypes.DAILY,
      hour: REMINDER_HOUR,
      minute: 0,
      channelId: 'reminders',
    },
  });
}

// Waits a moment after the home screen loads so the permission prompt and the module load never
// compete with first paint or the startup measurement.
export function useDailyReminder(enabled: boolean, mayAsk: boolean) {
  useEffect(() => {
    if (!enabled) return;
    const timer = setTimeout(() => {
      scheduleDailyReminder({ mayAsk }).catch((e) => Observe.reportError(e)); // no reminder is not worth breaking the app
    }, 1500);
    return () => clearTimeout(timer);
  }, [enabled, mayAsk]);
}
