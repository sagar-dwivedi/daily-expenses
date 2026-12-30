import type { Tabs } from 'expo-router';
import { useEffect, useState, type ComponentProps, type RefObject } from 'react';
import { Image, Keyboard, Pressable, StyleSheet, View, type ViewInstance } from 'react-native';
import { GestureDetector, usePanGesture } from 'react-native-gesture-handler';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  type SharedValue,
} from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

import { haptics } from '../haptics';
import { TAB_BAR_HEIGHT, useTabBarSpace } from '../hooks/useTabBarSpace';
import { radius, themed, useColors } from '../theme';
import { Glass } from './Glass';

const icons: Record<string, number> = {
  index: require('../../assets/tabs/today.png'),
  history: require('../../assets/tabs/history.png'),
  stats: require('../../assets/tabs/spending.png'),
  learn: require('../../assets/tabs/learn.png'),
};

const INSET = 4; // between the bar's edge and the capsule

type Props = Parameters<NonNullable<ComponentProps<typeof Tabs>['tabBar']>>[0] & {
  blurTarget: RefObject<ViewInstance | null>;
};

// iOS's tab capsule: quick to leave, with a trace of give as it lands.
const GLIDE = { duration: 420, dampingRatio: 0.82 };

// iOS's floating glass tab bar. The capsule slides to the chosen tab, and can be dragged along the bar:
// the tab under the finger lights up and opens on release. All of the movement runs on the UI thread and
// starts with the touch, so building the next page can't hold it up.
export function GlassTabBar({ state, descriptors, emitter, navigateToTab, blurTarget }: Props) {
  const styles = useStyles();
  const { bottom } = useTabBarSpace();
  const [width, setWidth] = useState(0);
  const count = state.routes.length;
  const current = state.index;
  const slot = Math.max(0, (width - 2 * INSET) / count);

  const position = useSharedValue(current); // the capsule's place, counted in tabs
  const target = useSharedValue(current); // the tab it is heading for or being held over
  const lift = useSharedValue(0); // 1 while touched: the capsule swells a little
  // Catches changes that didn't start here, such as Android's back button.
  useEffect(() => {
    if (target.get() === current) return;
    target.set(current);
    position.set(withSpring(current, GLIDE));
  }, [position, target, current]);
  const capsule = useAnimatedStyle(() => ({
    width: slot,
    transform: [
      { translateX: position.get() * slot },
      { scaleX: 1 + 0.06 * lift.get() },
      { scaleY: 1 + 0.1 * lift.get() },
    ],
  }));

  function open(index: number) {
    const route = state.routes[index];
    Keyboard.dismiss(); // Today's amount field may have it open
    // On the tab already open, this is what scrolls its list to the top.
    const event = emitter.emit({ type: 'tabPress', target: route.key, canPreventDefault: true });
    if (index !== current && !event.defaultPrevented) navigateToTab(route.key);
  }

  function press(index: number) {
    target.set(index);
    position.set(withSpring(index, GLIDE));
    haptics.tick();
    open(index);
  }

  function follow(x: number) {
    'worklet';
    const place = Math.min(Math.max((x - INSET) / slot - 0.5, 0), count - 1);
    position.set(place);
    const next = Math.round(place);
    if (next === target.get()) return;
    target.set(next);
    scheduleOnRN(haptics.tick);
  }

  const drag = usePanGesture({
    activeOffsetX: [-8, 8],
    onActivate: (e) => {
      'worklet';
      lift.set(withSpring(1, GLIDE));
      follow(e.x);
    },
    onUpdate: (e) => {
      'worklet';
      follow(e.x);
    },
    onDeactivate: () => {
      'worklet';
      lift.set(withSpring(0, GLIDE));
      position.set(withSpring(target.get(), GLIDE));
      if (target.get() !== current) scheduleOnRN(open, target.get());
    },
  });

  return (
    <GestureDetector gesture={drag}>
      <View
        style={[styles.bar, { bottom }]}
        collapsable={false}
        accessibilityRole="tablist"
        onLayout={(e) => setWidth(e.nativeEvent.layout.width)}
      >
        <Glass blurTarget={blurTarget} />
        {width > 0 ? <Animated.View style={[styles.capsule, capsule]} /> : null}
        {state.routes.map((route, index) => {
          const label = descriptors[route.key].options.title ?? route.name;
          return (
            <Pressable
              key={route.key}
              style={styles.tab}
              onPressIn={() => {
                if (index === current) lift.set(withSpring(1, GLIDE));
              }}
              onPressOut={() => lift.set(withSpring(0, GLIDE))}
              onPress={() => press(index)}
              accessibilityRole="tab"
              accessibilityLabel={label}
              accessibilityState={{ selected: index === current }}
            >
              <TabFace icon={icons[route.name]} index={index} position={position} />
            </Pressable>
          );
        })}
      </View>
    </GestureDetector>
  );
}

type FaceProps = { icon: number; index: number; position: SharedValue<number> };

// The icon, drawn twice: a tinted copy fades in over the plain one as the capsule arrives.
function TabFace({ icon, index, position }: FaceProps) {
  const styles = useStyles();
  const colors = useColors();
  const tinted = useAnimatedStyle(() => ({
    opacity: Math.max(0, 1 - Math.abs(position.get() - index)),
  }));
  const plain = useAnimatedStyle(() => ({ opacity: Math.min(1, Math.abs(position.get() - index)) }));
  const face = (color: string) => <Image source={icon} style={styles.icon} tintColor={color} />;
  return (
    <>
      <Animated.View style={[styles.face, plain]}>{face(colors.text)}</Animated.View>
      <Animated.View style={[styles.face, styles.faceOver, tinted]}>{face(colors.accent)}</Animated.View>
    </>
  );
}

const useStyles = themed((colors) =>
  StyleSheet.create({
    bar: {
      position: 'absolute',
      alignSelf: 'center',
      width: 304,
      height: TAB_BAR_HEIGHT,
      padding: INSET,
      flexDirection: 'row',
      borderRadius: radius.pill,
      boxShadow: '0 6px 24px rgba(0, 0, 0, 0.14)',
    },
    capsule: {
      position: 'absolute',
      top: INSET,
      bottom: INSET,
      left: INSET,
      borderRadius: radius.pill,
      backgroundColor: colors.glassSelected,
    },
    tab: { flex: 1, justifyContent: 'center' },
    face: { alignItems: 'center' },
    faceOver: { position: 'absolute', left: 0, right: 0 },
    icon: { width: 28, height: 28 },
  }),
);
