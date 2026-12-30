import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { space } from '../theme';

export const TAB_BAR_HEIGHT = 60;

// The tab bar floats over the screens. This is where it sits, and how much room a tab leaves at the
// bottom so its last row can scroll clear of it.
export function useTabBarSpace() {
  const bottom = useSafeAreaInsets().bottom + space.sm;
  return { bottom, clearance: bottom + TAB_BAR_HEIGHT + space.lg };
}
