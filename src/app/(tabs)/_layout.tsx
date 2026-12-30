import { BlurTargetView, BlurView } from 'expo-blur';
import { Tabs } from 'expo-router';
import { createRef, useState } from 'react';
import { Image, Keyboard, Pressable, StyleSheet, type ColorValue, type ViewInstance } from 'react-native';

import { haptics } from '../../haptics';
import { TAB_BAR_HEIGHT, useTabBarSpace } from '../../hooks/useTabBarSpace';
import { font, radius, space, themed, useColors, useIsDark } from '../../theme';

// Material Symbols, outlined at rest and filled when selected.
const icons = {
  today: {
    default: require('../../../assets/tabs/today.png'),
    selected: require('../../../assets/tabs/today-filled.png'),
  },
  history: {
    default: require('../../../assets/tabs/history.png'),
    selected: require('../../../assets/tabs/history-filled.png'),
  },
  spending: {
    default: require('../../../assets/tabs/spending.png'),
    selected: require('../../../assets/tabs/spending-filled.png'),
  },
  learn: {
    default: require('../../../assets/tabs/learn.png'),
    selected: require('../../../assets/tabs/learn-filled.png'),
  },
};

const tab = (title: string, icon: keyof typeof icons) => ({
  title,
  tabBarIcon: ({ focused, color }: { focused: boolean; color: ColorValue }) => (
    <Image
      source={focused ? icons[icon].selected : icons[icon].default}
      style={{ width: 24, height: 24 }}
      tintColor={color}
    />
  ),
});

// The app's four places, in a floating glass bar. Anything opened from a tab (a lesson, the account)
// covers it. Each tab is built on its first visit, not at launch.
export default function TabsLayout() {
  const styles = useStyles();
  const colors = useColors();
  const isDark = useIsDark();
  const { bottom } = useTabBarSpace();
  // Android blurs a named view, not whatever is behind, so each tab is a target and the bar uses the
  // one on screen.
  const [targets] = useState(() => ({
    index: createRef<ViewInstance>(),
    history: createRef<ViewInstance>(),
    stats: createRef<ViewInstance>(),
    learn: createRef<ViewInstance>(),
  }));
  return (
    <Tabs
      screenListeners={{
        tabPress: () => {
          Keyboard.dismiss(); // Today's amount field may have it open
          haptics.tick();
        },
      }}
      screenLayout={({ route, children }) => (
        <BlurTargetView ref={targets[route.name as keyof typeof targets]} style={styles.screen}>
          {children}
        </BlurTargetView>
      )}
      screenOptions={({ route }) => ({
        headerShown: false,
        sceneStyle: { backgroundColor: colors.background },
        tabBarStyle: [styles.bar, { bottom }],
        tabBarBackground: () => (
          <BlurView
            key={`${route.name}-${isDark}`}
            blurTarget={targets[route.name as keyof typeof targets]}
            // Android 11 and older can't blur cheaply: they get the tinted, see-through bar without it.
            blurMethod="dimezisBlurViewSdk31Plus"
            intensity={50}
            tint={isDark ? 'dark' : 'light'}
            style={styles.glass}
          />
        ),
        // The selected tab sits in a soft capsule, with its icon and label tinted. No ripple: iOS has none.
        tabBarButton: ({ ref: _ref, style, ...props }) => (
          <Pressable
            {...props}
            android_ripple={undefined}
            style={[style, styles.item, props['aria-selected'] && styles.itemSelected]}
          />
        ),
        tabBarLabelStyle: styles.label,
        tabBarActiveTintColor: colors.accent,
        tabBarInactiveTintColor: colors.text,
      })}
    >
      <Tabs.Screen name="index" options={tab('Today', 'today')} />
      <Tabs.Screen name="history" options={tab('History', 'history')} />
      <Tabs.Screen name="stats" options={tab('Spending', 'spending')} />
      <Tabs.Screen name="learn" options={tab('Learn', 'learn')} />
    </Tabs>
  );
}

const useStyles = themed((colors) =>
  StyleSheet.create({
    screen: { flex: 1, backgroundColor: colors.background },
    bar: {
      position: 'absolute',
      height: TAB_BAR_HEIGHT,
      marginHorizontal: space.lg,
      paddingHorizontal: space.xs,
      paddingBottom: 0,
      borderTopWidth: 0,
      backgroundColor: 'transparent',
      elevation: 0,
    },
    // The tint keeps the labels readable over anything; the light edge is what makes it read as glass.
    glass: {
      ...StyleSheet.absoluteFill,
      overflow: 'hidden',
      borderRadius: radius.pill,
      borderWidth: 1,
      borderColor: colors.glassEdge,
      backgroundColor: colors.glass,
    },
    item: { marginVertical: space.xs, padding: 0, justifyContent: 'center', borderRadius: radius.pill },
    itemSelected: { backgroundColor: colors.glassSelected },
    label: { fontFamily: font.semibold, fontSize: 11, lineHeight: 14 },
  }),
);
