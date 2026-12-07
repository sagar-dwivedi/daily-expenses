import { useState } from 'react';
import {
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
  type LayoutChangeEvent,
  type GestureResponderEvent,
} from 'react-native';
import Svg, { Circle, Defs, Line, LinearGradient, Path, Stop } from 'react-native-svg';

import { colors, font } from '../theme';

const MIN_HEIGHT = 170;
const MAX_HEIGHT = 280;
const PAD = 12;
const TOP = 22; // room above the plot for the max label
// Room for one axis label, e.g. "12 Dec", so neighbours don't overlap.
const LABEL_W = 64;

type Props = {
  values: number[];
  labels: string[]; // short x-axis text
  titles: string[]; // full text for the tooltip
  formatValue: (value: number) => string;
  accessibilityLabel: string;
  average?: number; // drawn as a dashed reference line
  pinned?: number[]; // indices whose axis label must always show
};

// Single-series line chart. Touch anywhere on it to read the nearest point.
export function LineChart({
  values,
  labels,
  titles,
  formatValue,
  accessibilityLabel,
  average,
  pinned = [],
}: Props) {
  // Sized so the whole stats screen fits one tall phone (about 890 dp) without scrolling.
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

  function nearestIndex(locationX: number) {
    if (values.length === 0) return null;
    let best = 0;
    for (let i = 1; i < values.length; i++) {
      if (Math.abs(points[i].x - locationX) < Math.abs(points[best].x - locationX)) best = i;
    }
    return best;
  }

  function onTouch(e: GestureResponderEvent) {
    setSelected(nearestIndex(e.nativeEvent.locationX));
  }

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
      <View style={styles.readout} accessibilityLiveRegion="polite">
        {sel !== null ? (
          <>
            <Text style={styles.readoutLabel}>{titles[sel]}</Text>
            <Text style={styles.readoutValue}>{formatValue(values[sel])}</Text>
          </>
        ) : (
          <Text style={styles.readoutHint}>Touch and drag on the chart to read any point</Text>
        )}
      </View>
      <View
        style={{ height: HEIGHT }}
        onStartShouldSetResponder={() => true}
        onResponderGrant={onTouch}
        onResponderMove={onTouch}
        onResponderRelease={() => setSelected(null)}
        onResponderTerminate={() => setSelected(null)}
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
              <Path d={linePath} stroke={colors.accent} strokeWidth={2} fill="none" strokeLinejoin="round" />
            ) : null}
            {peakIdx !== null ? (
              <Circle
                cx={points[peakIdx].x}
                cy={points[peakIdx].y}
                r={5}
                fill={colors.text}
                stroke={colors.card}
                strokeWidth={2}
              />
            ) : null}
            {sel !== null ? (
              <>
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
                  stroke={colors.card}
                  strokeWidth={2}
                />
              </>
            ) : null}
          </Svg>
        ) : null}
        {width > 0 ? <Text style={styles.maxLabel}>{formatValue(max)}</Text> : null}
      </View>

      {showAverage && width > 0 ? (
        <Text style={styles.averageLabel} numberOfLines={1}>
          Dashed line: average {formatValue(average)}
        </Text>
      ) : null}

      {width > 0 ? (
        <View style={styles.axis}>
          {labelIdx.map((i) => {
            // Centre each label under its point, kept inside the chart's bounds.
            const left = Math.min(Math.max(xAt(i) - LABEL_W / 2, 0), width - LABEL_W);
            const isToday = i === labels.length - 1;
            return (
              <Text
                key={`${labels[i]}-${i}`}
                style={[styles.axisLabel, isToday && styles.axisLabelToday, { left }]}
                numberOfLines={1}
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
  wrap: { width: '100%' },
  axis: { height: 18, marginTop: 8 },
  axisLabel: {
    position: 'absolute',
    top: 0,
    width: LABEL_W,
    textAlign: 'center',
    fontSize: 12,
    fontFamily: font.regular,
    color: colors.muted,
  },
  axisLabelToday: { color: colors.text, fontFamily: font.semibold },
  averageLabel: { marginTop: 6, fontSize: 14, fontFamily: font.regular, color: colors.muted },
  maxLabel: {
    position: 'absolute',
    top: 0,
    left: PAD,
    fontSize: 12,
    fontFamily: font.regular,
    color: colors.muted,
    fontVariant: ['tabular-nums'],
  },
  // Fixed-height readout above the plot, so a touch never hides the line.
  readout: { height: 44, justifyContent: 'center', marginBottom: 4 },
  readoutLabel: { fontSize: 14, fontFamily: font.regular, color: colors.muted },
  readoutValue: { fontSize: 20, fontFamily: font.bold, color: colors.text, fontVariant: ['tabular-nums'] },
  readoutHint: { fontSize: 14, fontFamily: font.regular, color: colors.muted },
});
