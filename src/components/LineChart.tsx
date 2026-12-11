import { useEffect, useState } from 'react';
import { StyleSheet, Text, useWindowDimensions, View, type LayoutChangeEvent } from 'react-native';
import { GestureDetector, usePanGesture } from 'react-native-gesture-handler';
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

type Props = {
  values: number[];
  labels: string[]; // short x-axis text
  formatValue: (value: number) => string;
  accessibilityLabel: string;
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
              {areaPath ? <Path d={areaPath} fill="url(#fill)" /> : null}
              {linePath ? (
                <Path
                  d={linePath}
                  stroke={colors.accent}
                  strokeWidth={2.5}
                  fill="none"
                  strokeLinejoin="round"
                  strokeLinecap="round"
                />
              ) : null}
              {peakIdx !== null ? (
                <Circle
                  cx={points[peakIdx].x}
                  cy={points[peakIdx].y}
                  r={5}
                  fill={colors.text}
                  stroke={colors.background}
                  strokeWidth={2}
                />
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
