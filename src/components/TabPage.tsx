import { BlurTargetView } from 'expo-blur';
import { useRef, type ReactNode } from 'react';
import { StyleSheet, View, type ViewInstance } from 'react-native';
import {
  type ScrollHandlerProcessed,
  useAnimatedScrollHandler,
  useSharedValue,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useTabBarSpace } from '../hooks/useTabBarSpace';
import { space, themed } from '../theme';
import { CompactTitle } from './ScreenHeader';

type Props = {
  title: string;
  // Draws the scroller. It fills the screen, starts with a TabHeader, and must take both of these.
  children: (scroll: {
    onScroll: ScrollHandlerProcessed;
    room: { paddingTop: number; paddingBottom: number }; // clear of the status bar and the tab bar
  }) => ReactNode;
};

// A tab whose page scrolls under iOS's frosted bar.
export function TabPage({ title, children }: Props) {
  const styles = useStyles();
  const { top } = useSafeAreaInsets();
  const { clearance } = useTabBarSpace();
  const page = useRef<ViewInstance>(null);
  const scrollY = useSharedValue(0);
  const onScroll = useAnimatedScrollHandler((e) => scrollY.set(e.contentOffset.y));
  return (
    <View style={styles.page}>
      <BlurTargetView ref={page} style={styles.page}>
        {children({ onScroll, room: { paddingTop: top + space.md, paddingBottom: clearance } })}
      </BlurTargetView>
      <CompactTitle title={title} scrollY={scrollY} blurTarget={page} />
    </View>
  );
}

const useStyles = themed((colors) =>
  StyleSheet.create({ page: { flex: 1, backgroundColor: colors.background } }),
);
