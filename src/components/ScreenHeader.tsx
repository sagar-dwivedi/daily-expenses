import { router } from 'expo-router';
import type { RefObject } from 'react';
import { Platform, Pressable, StyleSheet, Text, View, type ViewInstance } from 'react-native';
import Animated, {
  interpolate,
  type SharedValue,
  useAnimatedStyle,
  useDerivedValue,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { HIT, radius, space, type, themed } from '../theme';
import { Glass } from './Glass';

// Back button on the left, centred title: for screens opened over the tabs.
export function ScreenHeader({ title }: { title: string }) {
  const styles = useStyles();
  return (
    <View style={styles.bar}>
      <Pressable
        onPress={() => router.back()}
        accessibilityRole="button"
        accessibilityLabel="Back"
        style={({ pressed }) => [styles.backButton, pressed && styles.pressed]}
      >
        <Text style={styles.back}>‹</Text>
      </Pressable>
      <Text style={styles.title} accessibilityRole="header" numberOfLines={1}>
        {title}
      </Text>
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

const BAR = 44; // iOS's bar height below the status bar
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
      <Glass blurTarget={blurTarget} style={styles.barGlass} />
      <Animated.Text style={[styles.compactText, text]}>{title}</Animated.Text>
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
    backButton: {
      width: HIT,
      height: HIT,
      borderRadius: radius.pill,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: colors.card,
    },
    pressed: { opacity: 0.6 },
    // The glyph sits low and to the right in its box; the offsets centre it in the circle.
    back: {
      ...type.largeTitle,
      color: colors.text,
      includeFontPadding: false,
      marginTop: -6,
      marginRight: 3,
    },
    title: { ...type.headline, flex: 1, textAlign: 'center', color: colors.text, marginHorizontal: space.md },
    spacer: { width: HIT },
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
