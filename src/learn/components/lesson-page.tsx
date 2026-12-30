import { BlurTargetView } from 'expo-blur';
import { useRef, type ReactNode, type RefObject } from 'react';
import { StyleSheet, Text, View, type ScrollViewInstance, type ViewInstance } from 'react-native';
import Animated, {
  interpolate,
  useAnimatedScrollHandler,
  useAnimatedStyle,
  useSharedValue,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { BarGlass, ScreenHeader } from '../../components/ScreenHeader';
import { GUTTER, HIT, space, type, themed } from '../../theme';
import { ProgressBar } from './progress-bar';

type Props = {
  title: string;
  /** Also draws the title large on the page; the bar's own appears once that has scrolled away. */
  largeTitle?: boolean;
  /** Shown in the bar, under the title. */
  progress?: { done: number; total: number };
  /** The main action, below the page. */
  footer: ReactNode;
  scroller?: RefObject<ScrollViewInstance | null>;
  onContentSizeChange?: () => void;
  children: ReactNode;
};

/** A lesson screen: the page passes under iOS's frosted bar and melts away above the main action. */
export function LessonPage({
  title,
  largeTitle = false,
  progress,
  footer,
  scroller,
  onContentSizeChange,
  children,
}: Props) {
  const styles = useStyles();
  const { top } = useSafeAreaInsets();
  const page = useRef<ViewInstance>(null);
  const scrollY = useSharedValue(0);
  const onScroll = useAnimatedScrollHandler((e) => scrollY.set(e.contentOffset.y));
  const glass = useAnimatedStyle(() => ({
    opacity: interpolate(scrollY.get(), [0, space.sm], [0, 1], 'clamp'),
  }));
  const titleEnd = useSharedValue(0); // how far to scroll before the large title has gone
  const small = useAnimatedStyle(() => ({
    opacity: largeTitle
      ? interpolate(scrollY.get(), [titleEnd.get() - space.lg, titleEnd.get()], [0, 1], 'clamp')
      : 1,
  }));
  const bar = top + space.md + HIT + space.md + (progress ? PROGRESS : 0);

  return (
    <View style={styles.page}>
      <BlurTargetView ref={page} style={styles.page}>
        <Animated.ScrollView
          ref={scroller}
          onScroll={onScroll}
          showsVerticalScrollIndicator={false}
          fadingEdgeLength={{ start: 0, end: space.xxl }}
          contentContainerStyle={{ paddingTop: bar + space.sm, paddingBottom: space.xxl }}
          onContentSizeChange={onContentSizeChange}
        >
          {largeTitle ? (
            <Text
              // The bar's title is the one screen readers get.
              importantForAccessibility="no"
              style={styles.large}
              onLayout={(e) => titleEnd.set(e.nativeEvent.layout.height)}
            >
              {title}
            </Text>
          ) : null}
          {children}
        </Animated.ScrollView>
      </BlurTargetView>
      {footer}
      <View style={[styles.bar, { height: bar, paddingTop: top + space.md }]}>
        <Animated.View style={[StyleSheet.absoluteFill, glass]}>
          <BarGlass blurTarget={page} />
        </Animated.View>
        <ScreenHeader title={title} titleStyle={small} />
        {progress ? <ProgressBar {...progress} /> : null}
      </View>
    </View>
  );
}

const PROGRESS = 4 + space.md; // the progress line and the gap below it

const useStyles = themed((colors) =>
  StyleSheet.create({
    large: { ...type.largeTitle, color: colors.text, paddingHorizontal: GUTTER, paddingBottom: space.sm },
    page: { flex: 1, backgroundColor: colors.background },
    bar: { position: 'absolute', top: 0, left: 0, right: 0, paddingHorizontal: GUTTER },
  }),
);
