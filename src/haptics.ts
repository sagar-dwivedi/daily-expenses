type HapticsModule = typeof import('expo-haptics');

// expo-haptics is native code. A build made before it was added throws when it is imported, and an
// OTA update can reach such a build, so load it on first use and do nothing if it is missing.
let loaded: HapticsModule | null | undefined;
function module(): HapticsModule | null {
  if (loaded === undefined) {
    try {
      // eslint-disable-next-line @typescript-eslint/no-require-imports
      loaded = require('expo-haptics') as HapticsModule;
    } catch {
      loaded = null;
    }
  }
  return loaded;
}

function play(effect: (h: HapticsModule) => Promise<void>) {
  const h = module();
  if (h) effect(h).catch(() => {}); // feedback is a nicety: never let it surface as an error
}

// Android's own haptic effects (no vibrate permission needed); they follow the system touch-feedback setting.
export const haptics = {
  added: () => play((h) => h.performAndroidHapticsAsync(h.AndroidHaptics.Confirm)),
  deleted: () => play((h) => h.performAndroidHapticsAsync(h.AndroidHaptics.Context_Click)),
  // Scrubbing the chart onto a new point.
  tick: () => play((h) => h.performAndroidHapticsAsync(h.AndroidHaptics.Segment_Tick)),
  // A level gained or a badge unlocked.
  reward: () => play((h) => h.notificationAsync(h.NotificationFeedbackType.Success)),
};
