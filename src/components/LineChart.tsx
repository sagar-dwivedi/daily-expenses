import { useEffect, useState } from 'react';
import { StyleSheet, Text, useWindowDimensions, View, type LayoutChangeEvent } from 'react-native';
import { GestureDetector, usePanGesture } from 'react-native-gesture-handler';
import Animated, {
  Easing,
  interpolate,
  useAnimatedProps,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import Svg, { Circle, Defs, Line, LinearGradient, Path, Stop } from 'react-native-svg';

import { colors, space, type } from '../theme';

const MIN_HEIGHT = 170;
const MAX_HEIGHT = 280;
const PAD = 12;
const TOP = 22; // room above the plot for the max label
// Room for one axis label, e.g. "12 Dec", so neighbours don't overlap.
const LABEL_W = 72;
// Labels placed on the plot can't reflow, so they grow with the system font only up to this.
const AXIS_FONT_CAP = 1.3;

const DRAW_MS = 350;
const AnimatedPath = Animated.createAnimatedComponent(Path);
const AnimatedCircle = Animated.createAnimatedComponent(Circle);

// 0 → 1 once, starting on the first frame. The pieces below are keyed by the period, so a new
// instance (and a fresh 0) appears together with the new data: there is no frame of the full new
// line before it starts drawing. With reduce-motion on, Reanimated jumps straight to the end.
function useDraw() {
  const progress = useSharedValue(0);
  useEffect(() => {
    progress.value = withTiming(1, { duration: DRAW_MS, easing: Easing.out(Easing.cubic) });
  }, [progress]);
  return progress;
}

// The line draws itself left to right by sliding its dash pattern: colour stays at full strength.
function DrawnLine({ d, length }: { d: string; length: number }) {
  const progress = useDraw();
  const props = useAnimatedProps(() => ({ strokeDashoffset: length * (1 - progress.value) }));
  return (
    <AnimatedPath
      d={d}
      stroke={colors.accent}
      strokeWidth={2.5}
      fill="none"
      strokeLinejoin="round"
      strokeLinecap="round"
      strokeDasharray={[length + 1, length + 1]}
      animatedProps={props}
    />
  );
}

// The fill under the line fades in as it is drawn.
function DrawnArea({ d }: { d: string }) {
  const progress = useDraw();
  const props = useAnimatedProps(() => ({ opacity: progress.value }));
  return <AnimatedPath d={d} fill="url(#fill)" animatedProps={props} />;
}

// The highest-point marker appears as the line reaches the end.
function DrawnPeak({ x, y }: { x: number; y: number }) {
  const progress = useDraw();
  const props = useAnimatedProps(() => ({ opacity: interpolate(progress.value, [0.7, 1], [0, 1], 'clamp') }));
  return (
    <AnimatedCircle
      cx={x}
      cy={y}
      r={5}
      fill={colors.text}
      stroke={colors.background}
      strokeWidth={2}
      animatedProps={props}
    />
  );
}

type Props = {
  values: number[];
  labels: string[]; // short x-axis text
  formatValue: (value: number) => string;
  accessibilityLabel: string;
  // Replays the draw-in when it changes (the period); a data refresh with the same key doesn't redraw.
  drawKey: string;
  average?: number; // drawn as a dashed reference line
  pinned?: number[]; // indices whose axis label must always show
  onActiveChange?: (active: boolean) => void; // true while a finger is dragging on the chart
  onSelect?: (index: number | null) => void; // the point under the finger, null when it lifts
};

// Single-series line chart. Touch anywhere on it to read the nearest point.
export function LineChart({
  values,
  labels,
  formatValue,
  accessibilityLabel,
  drawKey,
  average,
  pinned = [],
  onActiveChange,
  onSelect,
}: Props) {
  // Scales with the screen height, within limits; the stats screen scrolls for the rest.
  const HEIGHT = Math.round(Math.min(Math.max(useWindowDimensions().height * 0.22, MIN_HEIGHT), MAX_HEIGHT));
  const [width, setWidth] = useState(0);
  const [selected, setSelected] = useState<number | null>(null);

  const max = Math.max(...values, 1);
  const innerW = Math.max(width - PAD * 2, 0);
  const innerH = HEIGHT - TOP - PAD;
  const xAt = (i: number) =>
    values.length > 1 ? PAD + (i * innerW) / (values.length - 1) : PAD + innerW / 2;
  const yAt = (v: number) => TOP + innerH - (v / max) * innerH;

  const points = values.map((v, i) => ({ x: xAt(i), y: yAt(v) }));
  const linePath = points
    .map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`)
    .join(' ');
  const areaPath =
    points.length > 0
      ? `${linePath} L ${points[points.length - 1].x.toFixed(1)} ${HEIGHT - PAD} L ${points[0].x.toFixed(1)} ${HEIGHT - PAD} Z`
      : '';

  // Total length of the line, for the draw-in's dash pattern.
  let lineLength = 0;
  for (let i = 1; i < points.length; i++) {
    lineLength += Math.hypot(points[i].x - points[i - 1].x, points[i].y - points[i - 1].y);
  }

  // If the chart goes away mid-drag, never leave the page locked or the headline on a stale point.
  useEffect(
    () => () => {
      onActiveChange?.(false);
      onSelect?.(null);
    },
    [onActiveChange, onSelect],
  );

  // Points are evenly spaced, so the nearest one comes straight from the x position.
  function select(x: number) {
    if (values.length === 0) return;
    const i = values.length > 1 ? Math.round(((x - PAD) / innerW) * (values.length - 1)) : 0;
    const next = Math.min(Math.max(i, 0), values.length - 1);
    setSelected(next);
    onSelect?.(next);
  }

  // The gesture system reports x relative to the chart itself, unlike a responder's locationX,
  // which is relative to whichever child was touched and jumps around. Horizontal drags read the
  // chart; a mostly vertical drag fails this gesture and scrolls the page.
  const pan = usePanGesture({
    runOnJS: true,
    activeOffsetX: [-6, 6],
    failOffsetY: [-12, 12],
    onActivate: (e) => {
      // Tell the page to stop scrolling: without this, a little vertical drift hands the touch
      // to the scroll view and the chart stops reading mid-drag.
      onActiveChange?.(true);
      select(e.x);
    },
    onUpdate: (e) => select(e.x),
    onFinalize: () => {
      onActiveChange?.(false);
      setSelected(null);
      onSelect?.(null);
    },
  });

  // Label every `step`-th point counting back from the last one, so today (the
  // last point) is always labelled and the spacing stays even.
  const maxLabels = Math.max(2, Math.floor(width / LABEL_W));
  const step = Math.max(1, Math.ceil(labels.length / maxLabels));
  const labelIdx: number[] = [];
  for (let i = labels.length - 1; i >= 0; i -= step) labelIdx.unshift(i);
  // Pinned points (the 1st of a month on the day view) are always labelled: each replaces the
  // nearest regular label, so the axis never reads "26 2 8" with no hint that the month changed.
  pinned.forEach((i) => {
    if (labelIdx.includes(i)) return;
    let near = -1;
    labelIdx.forEach((j, k) => {
      if (Math.abs(j - i) < step && (near < 0 || Math.abs(j - i) < Math.abs(labelIdx[near] - i))) near = k;
    });
    if (near >= 0) labelIdx[near] = i;
    else labelIdx.push(i);
  });
  labelIdx.sort((x, y) => x - y);

  // Mark the highest point, but only when there is spending to mark.
  const peakIdx = values.length > 0 && Math.max(...values) > 0 ? values.indexOf(Math.max(...values)) : null;

  // With a single point the average is that point, so the dashed line would only repeat it.
  const showAverage = average !== undefined && average > 0 && values.length > 1;

  const onLayout = (e: LayoutChangeEvent) => setWidth(e.nativeEvent.layout.width);
  const sel = selected !== null && points[selected] ? selected : null;

  return (
    <View onLayout={onLayout} style={styles.wrap}>
      <GestureDetector gesture={pan}>
        <View
          style={{ height: HEIGHT }}
          collapsable={false}
          accessible
          accessibilityRole="image"
          accessibilityLabel={accessibilityLabel}
        >
          {width > 0 ? (
            <Svg width={width} height={HEIGHT}>
              <Defs>
                <LinearGradient id="fill" x1="0" y1="0" x2="0" y2="1">
                  <Stop offset="0" stopColor={colors.accent} stopOpacity="0.25" />
                  <Stop offset="1" stopColor={colors.accent} stopOpacity="0" />
                </LinearGradient>
              </Defs>
              <Line
                x1={PAD}
                x2={width - PAD}
                y1={TOP}
                y2={TOP}
                stroke={colors.border}
                strokeWidth={StyleSheet.hairlineWidth}
              />
              <Line
                x1={PAD}
                x2={width - PAD}
                y1={HEIGHT - PAD}
                y2={HEIGHT - PAD}
                stroke={colors.border}
                strokeWidth={StyleSheet.hairlineWidth}
              />
              {points.map((p, i) => (
                <Line
                  key={`dot-${i}`}
                  x1={p.x}
                  x2={p.x}
                  y1={HEIGHT - PAD}
                  y2={HEIGHT - PAD + 3}
                  stroke={colors.border}
                  strokeWidth={StyleSheet.hairlineWidth}
                />
              ))}
              {labelIdx.map((i) => (
                <Line
                  key={`tick-${i}`}
                  x1={points[i].x}
                  x2={points[i].x}
                  y1={HEIGHT - PAD}
                  y2={HEIGHT - PAD + 4}
                  stroke={colors.muted}
                  strokeWidth={StyleSheet.hairlineWidth}
                />
              ))}
              {showAverage ? (
                <Line
                  x1={PAD}
                  x2={width - PAD}
                  y1={yAt(average)}
                  y2={yAt(average)}
                  stroke={colors.muted}
                  strokeWidth={1}
                  strokeDasharray="4 4"
                />
              ) : null}
              {areaPath ? <DrawnArea key={`area-${drawKey}`} d={areaPath} /> : null}
              {linePath ? <DrawnLine key={`line-${drawKey}`} d={linePath} length={lineLength} /> : null}
              {peakIdx !== null ? (
                <DrawnPeak key={`peak-${drawKey}`} x={points[peakIdx].x} y={points[peakIdx].y} />
              ) : null}
            </Svg>
          ) : null}
          {/* The cursor is its own layer, so moving it doesn't redraw the chart underneath. */}
          {width > 0 && sel !== null ? (
            <Svg width={width} height={HEIGHT} style={StyleSheet.absoluteFill} pointerEvents="none">
              <Line
                x1={points[sel].x}
                x2={points[sel].x}
                y1={TOP}
                y2={HEIGHT - PAD}
                stroke={colors.muted}
                strokeWidth={StyleSheet.hairlineWidth}
              />
              <Circle
                cx={points[sel].x}
                cy={points[sel].y}
                r={6}
                fill={colors.accent}
                stroke={colors.background}
                strokeWidth={2}
              />
            </Svg>
          ) : null}
          {width > 0 ? (
            <Text style={styles.maxLabel} maxFontSizeMultiplier={AXIS_FONT_CAP}>
              {formatValue(max)}
            </Text>
          ) : null}
        </View>
      </GestureDetector>

      {showAverage && width > 0 ? (
        <Text style={styles.averageLabel} numberOfLines={1}>
          Dashed line: average {formatValue(average)}
        </Text>
      ) : null}

      {width > 0 ? (
        <View style={styles.axis}>
          {labelIdx.map((i) => {
            // The first and last labels sit flush with the plot's ends (so today lines up with the
            // page edge and its tick); the rest are centred under their points.
            const last = labels.length - 1;
            const edge = labels.length > 1 ? (i === 0 ? 'start' : i === last ? 'end' : null) : null;
            const left =
              edge === 'start'
                ? PAD
                : edge === 'end'
                  ? width - PAD - LABEL_W
                  : Math.min(Math.max(xAt(i) - LABEL_W / 2, 0), width - LABEL_W);
            const isToday = i === last;
            return (
              <Text
                key={`${labels[i]}-${i}`}
                style={[
                  styles.axisLabel,
                  isToday && styles.axisLabelToday,
                  { left, textAlign: edge === 'start' ? 'left' : edge === 'end' ? 'right' : 'center' },
                ]}
                numberOfLines={1}
                maxFontSizeMultiplier={AXIS_FONT_CAP}
              >
                {labels[i]}
              </Text>
            );
          })}
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  // Wider than the page by PAD on each side, so the plot itself (which starts PAD in) lines up with
  // the content above and below it; the text lines below add the padding back.
  wrap: { marginHorizontal: -PAD },
  // Room for one axis label at the capped scale below (13 pt × 1.3, with its line height).
  axis: { height: 24, marginTop: space.sm },
  axisLabel: {
    ...type.caption,
    position: 'absolute',
    top: 0,
    width: LABEL_W,
    color: colors.muted,
  },
  axisLabelToday: { color: colors.text, fontFamily: type.label.fontFamily },
  averageLabel: { ...type.caption, marginTop: space.sm, paddingHorizontal: PAD, color: colors.muted },
  maxLabel: {
    ...type.caption,
    position: 'absolute',
    top: 0,
    left: PAD,
    color: colors.muted,
    fontVariant: ['tabular-nums'],
  },
});
