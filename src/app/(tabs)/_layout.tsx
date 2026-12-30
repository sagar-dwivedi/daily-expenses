import { BlurTargetView } from 'expo-blur';
import { router, Tabs } from 'expo-router';
import { createRef, useEffect, useState, type ComponentProps } from 'react';
import { Easing, type ViewInstance } from 'react-native';
import { useReducedMotion } from 'react-native-reanimated';

import { GlassTabBar } from '../../components/GlassTabBar';
import { useColors } from '../../theme';

type TabOptions = Extract<ComponentProps<typeof Tabs>['screenOptions'], { title?: string }>;

// iOS's tab change: the new page fades in over the old one and settles by a hair. Nothing slides
// sideways, since that means going deeper; the capsule in the bar shows the move. The new page is on top
// and solid by halfway, and only then does the old one fade, so the two are never both see-through.
const fadeAndSettle: TabOptions['sceneStyleInterpolator'] = ({ current }) => ({
  sceneStyle: {
    opacity: current.progress.interpolate({ inputRange: [-1, -0.5, 0.5, 1], outputRange: [0, 1, 1, 0] }),
    transform: [
      { scale: current.progress.interpolate({ inputRange: [-1, 0, 1], outputRange: [0.985, 1, 0.985] }) },
    ],
  },
});
const settle = { duration: 400, easing: Easing.out(Easing.quad) };

// The app's four places. Anything opened from a tab (a lesson, the account) covers the bar. The other
// tabs are built just after launch, one at a time, so the first visit is as smooth as the rest.
export default function TabsLayout() {
  const colors = useColors();
  const reduceMotion = useReducedMotion(); // the system setting: tabs then change instantly
  const page = { flex: 1, backgroundColor: colors.background };
  // Android blurs a named view, not whatever is behind, so each tab is a target and the bar uses the
  // one on screen.
  const [targets] = useState(() => ({
    index: createRef<ViewInstance>(),
    history: createRef<ViewInstance>(),
    stats: createRef<ViewInstance>(),
    learn: createRef<ViewInstance>(),
  }));
  useEffect(() => {
    const timers = (['/history', '/stats', '/learn'] as const).map((path, i) =>
      setTimeout(() => router.prefetch(path), 1200 + i * 500),
    );
    return () => timers.forEach(clearTimeout);
  }, []);
  const targetOf = (name: string) => targets[name as keyof typeof targets];

  return (
    <Tabs
      // Hidden tabs stay attached, so a visit doesn't have to put the page back first.
      detachInactiveScreens={false}
      tabBar={(props) => (
        <GlassTabBar {...props} blurTarget={targetOf(props.state.routes[props.state.index].name)} />
      )}
      screenLayout={({ route, children }) => (
        <BlurTargetView ref={targetOf(route.name)} style={page}>
          {children}
        </BlurTargetView>
      )}
      screenOptions={{
        headerShown: false,
        sceneStyle: page,
        animation: reduceMotion ? 'none' : 'fade',
        transitionSpec: { animation: 'timing', config: settle },
        sceneStyleInterpolator: fadeAndSettle,
      }}
    >
      <Tabs.Screen name="index" options={{ title: 'Today' }} />
      <Tabs.Screen name="history" options={{ title: 'History' }} />
      <Tabs.Screen name="stats" options={{ title: 'Spending' }} />
      <Tabs.Screen name="learn" options={{ title: 'Learn' }} />
    </Tabs>
  );
}
