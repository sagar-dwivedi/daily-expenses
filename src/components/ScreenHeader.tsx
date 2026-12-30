import { router } from 'expo-router';
import type { RefObject } from 'react';
import { Platform, Pressable, StyleSheet, Text, View, type TextStyle, type ViewInstance } from 'react-native';
import Animated, {
  type AnimatedStyle,
  interpolate,
  type SharedValue,
  useAnimatedStyle,
  useDerivedValue,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Path } from 'react-native-svg';

import { HIT, radius, space, type, themed, useColors } from '../theme';
import { Glass } from './Glass';

const BACK = 44; // iOS's bar button

// Back button on the left, centred title: for screens opened over the tabs.
export function ScreenHeader({
  title,
  titleStyle,
}: {
  title: string;
  titleStyle?: AnimatedStyle<TextStyle>;
}) {
  const styles = useStyles();
  const colors = useColors();
  return (
    <View style={styles.bar}>
      <Pressable
        onPress={() => router.back()}
        accessibilityRole="button"
        accessibilityLabel="Back"
        hitSlop={(HIT - BACK) / 2}
        style={({ pressed }) => [styles.backButton, pressed && styles.pressed]}
      >
        <Svg width={11} height={19} viewBox="0 0 11 19">
          <Path
            d="M9.5 1.5 L1.5 9.5 L9.5 17.5"
            stroke={colors.text}
            strokeWidth={2.4}
            strokeLinecap="round"
            strokeLinejoin="round"
            fill="none"
          />
        </Svg>
      </Pressable>
      <Animated.Text style={[styles.title, titleStyle]} accessibilityRole="header" numberOfLines={1}>
        {title}
      </Animated.Text>
      <View style={styles.spacer} />
    </View>
  );
}

// The title at the top of a tab. No back button: the tab bar is the way out.
export function TabHeader({ title }: { title: string }) {
  const styles = useStyles();
  return (
    <Text style={styles.tabTitle} accessibilityRole="header">
      {title}
    </Text>
  );
}

// The frosted backing of a bar at the top of a screen.
export function BarGlass({ blurTarget }: { blurTarget: RefObject<ViewInstance | null> }) {
  const styles = useStyles();
  return <Glass blurTarget={blurTarget} style={styles.barGlass} />;
}

// Below the status bar. iOS uses 44 to fit buttons; this bar only holds a title, and 44 looked empty
// under a small punch hole.
const BAR = 36;
// How far a tab scrolls before its large title has left the screen.
const LARGE_GONE = space.md + type.largeTitle.lineHeight;

type CompactProps = {
  title: string;
  scrollY: SharedValue<number>;
  blurTarget: RefObject<ViewInstance | null>; // the scroller, which runs up behind the status bar
};

// iOS's navigation bar. The page passes under frosted glass, first behind the status bar alone; once the
// large title has gone, the glass grows down and the small title takes over.
export function CompactTitle({ title, scrollY, blurTarget }: CompactProps) {
  const styles = useStyles();
  const { top } = useSafeAreaInsets();
  const grown = useDerivedValue(() =>
    interpolate(scrollY.get(), [LARGE_GONE - space.lg, LARGE_GONE], [0, 1], 'clamp'),
  );
  const bar = useAnimatedStyle(() => ({
    height: top + BAR * grown.get(),
    opacity: interpolate(scrollY.get(), [0, space.sm], [0, 1], 'clamp'),
  }));
  const text = useAnimatedStyle(() => ({ opacity: grown.get() }));
  return (
    <Animated.View
      style={[styles.compact, bar]}
      pointerEvents="none"
      // The large title is the one screen readers get.
      importantForAccessibility="no-hide-descendants"
    >
      <BarGlass blurTarget={blurTarget} />
      <Animated.Text style={[styles.compactText, text]} maxFontSizeMultiplier={1.3}>
        {title}
      </Animated.Text>
    </Animated.View>
  );
}

const useStyles = themed((colors) =>
  StyleSheet.create({
    bar: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      minHeight: HIT,
      marginBottom: space.md,
    },
    // The same glass as the tab bar.
    backButton: {
      width: BACK,
      height: BACK,
      borderRadius: radius.pill,
      alignItems: 'center',
      justifyContent: 'center',
      paddingRight: 2, // an arrowhead looks centred a little left of the middle
      backgroundColor: colors.glass,
      borderWidth: 1,
      borderColor: colors.glassEdge,
      boxShadow: '0 2px 12px rgba(0, 0, 0, 0.1)',
    },
    pressed: { opacity: 0.6 },
    title: { ...type.headline, flex: 1, textAlign: 'center', color: colors.text, marginHorizontal: space.md },
    spacer: { width: BACK },
    compact: { position: 'absolute', top: 0, left: 0, right: 0, overflow: 'hidden' },
    barGlass: {
      borderRadius: 0,
      borderWidth: 0,
      borderBottomWidth: StyleSheet.hairlineWidth,
      borderColor: colors.border,
      // Android 11 and older have no blur here, and a title over sharp text can't be read.
      backgroundColor: Number(Platform.Version) < 31 ? colors.background : `${colors.background}B3`,
    },
    compactText: {
      ...type.headline,
      position: 'absolute',
      bottom: (BAR - type.headline.lineHeight) / 2,
      left: 0,
      right: 0,
      textAlign: 'center',
      color: colors.text,
    },
    tabTitle: { ...type.largeTitle, color: colors.text, marginBottom: space.lg },
  }),
);
