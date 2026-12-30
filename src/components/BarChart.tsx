import { useEffect, useRef, useState } from 'react';
import { StyleSheet, Text, useWindowDimensions, View, type LayoutChangeEvent } from 'react-native';
import {
  GestureDetector,
  usePanGesture,
  useSimultaneousGestures,
  useTapGesture,
} from 'react-native-gesture-handler';
import Animated, { useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated';
import Svg, { Line } from 'react-native-svg';

import { haptics } from '../haptics';
import { motion, type, themed, useColors } from '../theme';

const MIN_HEIGHT = 170;
const MAX_HEIGHT = 280;
const PAD = 12;
const TOP = 22; // room above the plot for the max label
// Room for one axis label, e.g. "12 Dec", so neighbours don't overlap.
const LABEL_W = 72;
// Labels placed on the plot can't reflow, so they grow with the system font only up to this.
const AXIS_FONT_CAP = 1.3;

// Bars rise from the baseline, as in iOS's charts. Keyed by the period, so a new period starts from 0
// again. With reduce-motion on, Reanimated shows them at full height at once.
function Bars({ values, max, selected }: { values: number[]; max: number; selected: number | null }) {
  const styles = useStyles();
  const grown = useSharedValue(0);
  useEffect(() => {
    grown.set(withSpring(1, motion));
  }, [grown]);
  const rise = useAnimatedStyle(() => ({ transform: [{ scaleY: grown.get() }] }));
  return (
    <Animated.View style={[styles.bars, rise]}>
      {values.map((v, i) => (
        <View key={i} style={styles.slot}>
          {v > 0 ? (
            <View
              style={[
                styles.bar,
                { height: `${(v / max) * 100}%` },
                selected !== null && selected !== i && styles.barDimmed,
              ]}
            />
          ) : null}
        </View>
      ))}
    </Animated.View>
  );
}

type Props = {
  values: number[];
  labels: string[]; // short x-axis text
  formatValue: (value: number) => string;
  accessibilityLabel: string;
  // Replays the rise when it changes (the period); a data refresh with the same key doesn't replay it.
  drawKey: string;
  average?: number; // drawn as a dashed reference line
  pinned?: number[]; // indices whose axis label must always show
  onActiveChange?: (active: boolean) => void; // true while a finger is dragging on the chart
  selected: number | null; // the point being read
  onSelect: (index: number | null) => void; // a drag clears it on lifting; a tap keeps it until tapped again
};

// One bar per day, week or month. Tap or drag anywhere on it to read one; the others dim.
export function BarChart({
  values,
  labels,
  formatValue,
  accessibilityLabel,
  drawKey,
  average,
  pinned = [],
  onActiveChange,
  selected,
  onSelect,
}: Props) {
  const styles = useStyles();
  const colors = useColors();
  // Scales with the screen height, within limits; the stats screen scrolls for the rest.
  const HEIGHT = Math.round(Math.min(Math.max(useWindowDimensions().height * 0.22, MIN_HEIGHT), MAX_HEIGHT));
  const [width, setWidth] = useState(0);
  const last = useRef<number | null>(null); // the gesture callbacks read this, not possibly stale state

  const max = Math.max(...values, 1);
  const innerW = Math.max(width - PAD * 2, 0);
  const innerH = HEIGHT - TOP - PAD;
  const slot = innerW / values.length;
  const xAt = (i: number) => PAD + (i + 0.5) * slot;
  const yAt = (v: number) => TOP + innerH - (v / max) * innerH;

  // If the chart goes away mid-drag, never leave the page locked or the headline on a stale point.
  useEffect(
    () => () => {
      onActiveChange?.(false);
      onSelect(null);
    },
    [onActiveChange, onSelect],
  );

  // Bars are evenly spaced, so the one under the finger comes straight from the x position.
  function indexAt(x: number) {
    const i = Math.floor((x - PAD) / slot);
    return Math.min(Math.max(i, 0), values.length - 1);
  }

  function select(x: number) {
    if (values.length === 0) return;
    const next = indexAt(x);
    if (next === last.current) return; // same point: no re-render, no repeat tick
    last.current = next;
    haptics.tick();
    onSelect(next);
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
    // Not onFinalize: that also runs for a touch that never became a drag, and would undo a tap.
    onDeactivate: () => {
      onActiveChange?.(false);
      last.current = null;
      onSelect(null);
    },
  });
  const tap = useTapGesture({
    runOnJS: true,
    maxDistance: 6,
    onActivate: (e) => {
      if (values.length === 0) return;
      const next = indexAt(e.x);
      haptics.tick();
      onSelect(next === selected ? null : next);
    },
  });
  const gesture = useSimultaneousGestures(pan, tap);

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

  // The dashed line only helps when it differs from the top line: with one point, or one active
  // period (average equal to the maximum), it would just repeat it.
  const showAverage = average !== undefined && average > 0 && values.length > 1 && average < max * 0.98;

  const onLayout = (e: LayoutChangeEvent) => setWidth(e.nativeEvent.layout.width);
  const sel = selected !== null && selected < values.length ? selected : null;

  return (
    <View onLayout={onLayout} style={styles.wrap}>
      <GestureDetector gesture={gesture}>
        <View
          style={{ height: HEIGHT }}
          collapsable={false}
          accessible
          accessibilityRole="image"
          accessibilityLabel={accessibilityLabel}
        >
          <Bars key={drawKey} values={values} max={max} selected={sel} />
          {width > 0 ? (
            <Svg width={width} height={HEIGHT} style={StyleSheet.absoluteFill} pointerEvents="none">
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
              {sel !== null ? (
                <Line
                  x1={xAt(sel)}
                  x2={xAt(sel)}
                  y1={TOP}
                  y2={HEIGHT - PAD}
                  stroke={colors.muted}
                  strokeWidth={StyleSheet.hairlineWidth}
                />
              ) : null}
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
            </Svg>
          ) : null}
          {width > 0 && showAverage ? (
            // A key in the empty strip above the plot, same row as the max label: it never covers
            // the data, and the swatch matches the dashed line it names.
            <View style={styles.avgKey} pointerEvents="none">
              <Svg width={20} height={2}>
                <Line
                  x1={0}
                  x2={20}
                  y1={1}
                  y2={1}
                  stroke={colors.muted}
                  strokeWidth={1}
                  strokeDasharray="4 4"
                />
              </Svg>
              <Text style={styles.avgLabel} maxFontSizeMultiplier={AXIS_FONT_CAP}>
                Avg <Text style={styles.avgValue}>{formatValue(average)}</Text>
              </Text>
            </View>
          ) : null}
          {width > 0 ? (
            <Text style={styles.maxLabel} maxFontSizeMultiplier={AXIS_FONT_CAP}>
              {formatValue(max)}
            </Text>
          ) : null}
        </View>
      </GestureDetector>

      {width > 0 ? (
        <View style={styles.axis}>
          {labelIdx.map((i) => {
            const isToday = i === labels.length - 1;
            return (
              <Text
                key={`${labels[i]}-${i}`}
                style={[styles.axisLabel, isToday && styles.axisLabelToday, { left: xAt(i) - LABEL_W / 2 }]}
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

const useStyles = themed((colors) =>
  StyleSheet.create({
    // Wider than the page by PAD on each side, so the plot itself (which starts PAD in) lines up with
    // the content above and below it; the text lines below add the padding back.
    wrap: { marginHorizontal: -PAD },
    // Room for one axis label at the capped scale below (13 pt × 1.3, with its line height).
    // The plot already leaves PAD below its baseline so the labels need no extra gap.
    axis: { height: 24 },
    bars: {
      position: 'absolute',
      top: TOP,
      bottom: PAD,
      left: PAD,
      right: PAD,
      flexDirection: 'row',
      transformOrigin: 'bottom',
    },
    slot: { flex: 1, alignItems: 'center', justifyContent: 'flex-end' },
    // A tiny amount beside a big one still shows.
    bar: {
      width: '66%',
      maxWidth: 28,
      minHeight: 3,
      backgroundColor: colors.accent,
      borderTopLeftRadius: 4,
      borderTopRightRadius: 4,
    },
    barDimmed: { opacity: 0.3 },
    axisLabel: {
      ...type.caption,
      position: 'absolute',
      top: 0,
      width: LABEL_W,
      textAlign: 'center',
      color: colors.muted,
    },
    axisLabelToday: { color: colors.text, fontFamily: type.label.fontFamily },
    avgKey: { position: 'absolute', top: 0, right: PAD, flexDirection: 'row', alignItems: 'center', gap: 8 },
    // Quiet like the max label: the word is muted, only the figure is bright.
    avgLabel: { ...type.caption, color: colors.muted, fontVariant: ['tabular-nums'] },
    avgValue: { fontFamily: type.label.fontFamily, color: colors.text },
    maxLabel: {
      ...type.caption,
      position: 'absolute',
      top: 0,
      left: PAD,
      color: colors.muted,
      fontVariant: ['tabular-nums'],
    },
  }),
);
