import { initialWindowMetrics, useSafeAreaInsets } from 'react-native-safe-area-context';

import { space } from '../theme';

export const TAB_BAR_HEIGHT = 58;
const KEYBOARD_MIN = 100; // taller than any navigation bar, shorter than any keyboard

// The tab bar floats over the screens. This is where it sits, and how much room a tab leaves at the
// bottom so its last row can scroll clear of it.
export function useTabBarSpace() {
  const inset = useSafeAreaInsets().bottom;
  // Android counts an open keyboard as part of the bottom inset. As on iOS, the bar stays put and the
  // keyboard slides over it, so use the navigation bar's own inset then.
  const resting = inset > KEYBOARD_MIN ? (initialWindowMetrics?.insets.bottom ?? 0) : inset;
  const bottom = resting + space.sm;
  return { bottom, clearance: bottom + TAB_BAR_HEIGHT + space.lg };
}
