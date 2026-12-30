import { router, useFocusEffect } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useCallback, useMemo, useRef, useState, useEffect } from 'react';
import { Pressable, StyleSheet, Text, View, type ScrollViewInstance } from 'react-native';
import Animated, { FadeIn, LinearTransition } from 'react-native-reanimated';

import { BarChart } from '../../components/BarChart';
import { CompareRow } from '../../components/CompareRow';
import { EmptyState } from '../../components/EmptyState';
import { LoadError } from '../../components/LoadError';
import { ScrollToTop } from '../../components/ScrollToTop';
import { TabHeader } from '../../components/ScreenHeader';
import { SegmentedControl } from '../../components/SegmentedControl';
import { StatRow } from '../../components/StatRow';
import { TabPage } from '../../components/TabPage';
import { useDataVersion } from '../../db/dataVersion';
import { firstExpenseDate, listExpensesBetween, totalsBetween } from '../../db/expenses';
import type { Expense } from '../../types/expense';
import { Observe, useObserve } from '../../observe';
import { GUTTER, HIT, motion, radius, space, type, themed } from '../../theme';
import { formatPaise } from '../../utils/money';
import {
  averagePerPeriod,
  bucketsSince,
  medianPaise,
  bucketTotals,
  comparisons,
  isComparable,
  periodRange,
  spanLabel,
  topNotes,
  type Period,
} from '../../utils/stats';

const UNIT: Record<Period, string> = { day: 'day', week: 'week', year: 'month' };
const AVERAGE: Record<Period, string> = {
  day: 'Daily average',
  week: 'Weekly average',
  year: 'Monthly average',
};
const UNIT_PLURAL: Record<Period, string> = {
  day: 'Active days',
  week: 'Active weeks',
  year: 'Active months',
};

// Sections ease into their new places when a tab switch changes their height.
const sectionLayout = LinearTransition.springify(motion.duration).dampingRatio(motion.dampingRatio);
const MIN_POINTS = 7; // the narrowest chart worth drawing

const PERIODS: { key: Period; label: string; title: string }[] = [
  { key: 'day', label: '30 days', title: 'Last 30 days' },
  { key: 'week', label: '12 weeks', title: 'Last 12 weeks' },
  { key: 'year', label: '12 months', title: 'Last 12 months' },
];

export default function StatsScreen() {
  const styles = useStyles();
  const db = useSQLiteContext();
  const version = useDataVersion(); // reload when rows change, e.g. a restore finishing in the background
  const scroller = useRef<ScrollViewInstance>(null);
  const { markInteractive } = useObserve();
  const [period, setPeriod] = useState<Period>('day');
  // The period `expenses` was loaded for. Everything drawn follows this, not `period`, so tapping a tab
  // never shows the old rows bucketed into the new period for the frames before the query returns.
  const [viewPeriod, setViewPeriod] = useState<Period>('day');
  const [firstDate, setFirstDate] = useState<Date | null>(null);
  const [expenses, setExpenses] = useState<Expense[]>([]);
  // The buckets `expenses` was loaded for, set together with it: a reload after midnight moves both,
  // so the chart never pairs new rows with yesterday's buckets.
  const [range, setRange] = useState(() => periodRange('day', new Date()));
  const [chartActive, setChartActive] = useState(false); // a finger is dragging on the chart: pause page scrolling
  const [scrub, setScrub] = useState<number | null>(null); // the chart point being read
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0); // goes up on Try again, which reruns both loads
  const [loaded, setLoaded] = useState(false); // avoids flashing the empty state before the first load
  // The comparison cards' totals and the dates they cover, set together so they always agree.
  const [compare, setCompare] = useState(() => ({
    ready: false, // false until the first load, so the cards never flash zeros while the screen slides in
    dayNow: 0,
    dayPrev: 0,
    weekNow: 0,
    weekPrev: 0,
    dates: comparisons(new Date()),
  }));
  // The first expense date only changes when rows do, so a period tab switch reuses it.
  const firstCache = useRef<{ version: number; date: Date | null } | null>(null);

  // Reload when the period or the data changes. `version` also moves on at midnight, so there is no need
  // to reload on every visit.
  useEffect(() => {
    let active = true;
    (async () => {
      const cached = firstCache.current;
      const first = cached?.version === version ? cached.date : await firstExpenseDate(db);
      firstCache.current = { version, date: first };
      const current = periodRange(period, new Date());
      const rows = await listExpensesBetween(db, current.from.toISOString(), current.to.toISOString());
      if (active) {
        setFirstDate(first);
        setExpenses(rows);
        setRange(current);
        setViewPeriod(period);
        setLoaded(true);
        markInteractive();
      }
    })().catch((e) => {
      Observe.reportError(e);
      if (active) setFailed(true); // shown only if nothing has loaded yet; otherwise the screen stays as it was
    });
    return () => {
      active = false;
    };
    // `attempt` is a deliberate trigger: Try again.
  }, [db, period, markInteractive, version, attempt]);

  // Comparison widget: today vs the same time last week, and this week so far vs
  // the same point of last week. One query sums all four spans.
  const loadCompare = useCallback(() => {
    let active = true;
    (async () => {
      const now = new Date();
      const c = comparisons(now);
      const spans = [c.day.current, c.day.previous, c.week.current, c.week.previous].map((s) => ({
        fromIso: s.start.toISOString(),
        toIso: s.end.toISOString(),
      }));
      const [dayNow, dayPrev, weekNow, weekPrev] = await totalsBetween(db, spans);
      if (active) setCompare({ ready: true, dayNow, dayPrev, weekNow, weekPrev, dates: c });
    })().catch((e) => {
      Observe.reportError(e);
      if (active) setFailed(true);
    });
    return () => {
      active = false;
    };
    // `version` and `attempt` are deliberate triggers: the expense data changed, or Try again.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [db, version, attempt]);
  // New data loads at once, even while another tab is open, so a visit never starts with old totals.
  useEffect(() => loadCompare(), [loadCompare]);
  // "The same time last week" moves with the clock, so each visit refreshes it too, but only once the
  // tab change is over: redrawing during the fade made it stutter.
  useFocusEffect(
    useCallback(() => {
      let cancel: (() => void) | undefined;
      const timer = setTimeout(() => {
        cancel = loadCompare();
      }, 600);
      return () => {
        clearTimeout(timer);
        cancel?.();
      };
    }, [loadCompare]),
  );

  const periodTitle = PERIODS.find((p) => p.key === viewPeriod)?.title ?? '';

  // Start the chart at the first expense (at least MIN_POINTS wide), so a few days of history fill the
  // width instead of crowding into the right edge of a mostly empty window.
  const counted = bucketsSince(range.buckets, firstDate).length;
  const shown = useMemo(() => range.buckets.slice(-Math.max(counted, MIN_POINTS)), [range, counted]);
  const values = useMemo(() => bucketTotals(expenses, shown), [expenses, shown]);
  const labels = shown.map((b) => b.label);
  const titles = shown.map((b) => b.title);
  // On the day view, the 1st of each month keeps its label so the axis shows where the month changes.
  const pinned = viewPeriod === 'day' ? shown.flatMap((b, i) => (b.start.getDate() === 1 ? [i] : [])) : [];
  const total = values.reduce((sum, v) => sum + v, 0);
  const peakIndex = values.reduce((best, v, i) => (v > values[best] ? i : best), 0);
  const hasData = total > 0;
  const scrubbing = scrub !== null && scrub < values.length;
  // Averages cover only the period since the first expense: someone who started three days ago
  // has three days of history, not thirty, and empty days before that aren't zero-spend days.
  const activeCount = values.filter((v) => v > 0).length;
  // Per-period figure, still counting empty days since the start.
  const { average, over } = averagePerPeriod(values, counted);
  // Same window as the chart total: expenses from the first shown bucket on.
  const median = useMemo(() => {
    const from = shown[0].start.getTime();
    return medianPaise(expenses.filter((e) => new Date(e.createdAt).getTime() >= from));
  }, [expenses, shown]);
  const cmp = compare.dates;
  const notes = useMemo(() => topNotes(expenses), [expenses]);

  return (
    <TabPage title="Spending">
      {({ onScroll, room }) => (
        <>
          <ScrollToTop target={scroller} />
          <Animated.ScrollView
            onScroll={onScroll}
            ref={scroller}
            style={styles.scroll}
            showsVerticalScrollIndicator={false}
            scrollEnabled={!chartActive}
            alwaysBounceVertical={false}
            contentContainerStyle={[styles.scrollContent, room]}
          >
            <TabHeader title="Spending" />
            <View style={styles.segmented}>
              <SegmentedControl
                options={PERIODS.map((p) => ({
                  key: p.key,
                  label: p.label,
                  accessibilityLabel: p.title,
                }))}
                value={period}
                onChange={(next) => {
                  setPeriod(next);
                  setScrub(null);
                }}
              />
            </View>

            {/* Held back until both loads land, so the first frames of the slide-in show no ₹0.00 or empty
            cards. The queries are quick, so this appears as a short fade, not a wait. */}
            {loaded && compare.ready ? (
              <Animated.View entering={FadeIn.duration(motion.fade)}>
                <View style={styles.chartCard}>
                  <View style={styles.summary}>
                    {/* While a chart point is selected, the headline reads it instead of the period. */}
                    <Text style={styles.summaryLabel} accessibilityLiveRegion="polite">
                      {scrubbing ? titles[scrub] : periodTitle}
                    </Text>
                    <Text
                      style={styles.summaryTotal}
                      numberOfLines={1}
                      adjustsFontSizeToFit
                      minimumFontScale={0.5}
                    >
                      {formatPaise(scrubbing ? values[scrub] : total)}
                    </Text>
                  </View>

                  {hasData ? (
                    <BarChart
                      drawKey={viewPeriod}
                      average={average}
                      pinned={pinned}
                      onActiveChange={setChartActive}
                      values={values}
                      labels={labels}
                      selected={scrub}
                      onSelect={setScrub}
                      formatValue={formatPaise}
                      accessibilityLabel={`${periodTitle}, total ${formatPaise(total)}, average ${formatPaise(average)} per ${UNIT[viewPeriod]}, highest ${formatPaise(values[peakIndex])} on ${shown[peakIndex].title}`}
                    />
                  ) : (
                    <EmptyState
                      title="No Spending"
                      body="Expenses you add will appear here."
                      onAdd={() => router.navigate('/')}
                    />
                  )}
                </View>

                {/* These follow today, not the chosen period, so they sit with the days only. */}
                {viewPeriod === 'day' ? (
                  <Animated.View layout={sectionLayout} style={styles.section}>
                    <Text style={styles.sectionTitle} accessibilityRole="header">
                      Compared with last week
                    </Text>
                    <View style={styles.group}>
                      <CompareRow
                        title="Today"
                        subtitle={spanLabel(cmp.day.current.start, cmp.day.current.end)}
                        current={compare.dayNow}
                        previous={isComparable(cmp.day.previous, firstDate) ? compare.dayPrev : null}
                        baseline="last week"
                        baselineSpan={spanLabel(cmp.day.previous.start, cmp.day.previous.end)}
                      />
                      <CompareRow
                        title="This week"
                        subtitle={spanLabel(cmp.week.current.start, cmp.week.current.end)}
                        current={compare.weekNow}
                        previous={isComparable(cmp.week.previous, firstDate) ? compare.weekPrev : null}
                        baseline="last week"
                        baselineSpan={spanLabel(cmp.week.previous.start, cmp.week.previous.end)}
                      />
                    </View>
                  </Animated.View>
                ) : null}

                {hasData ? (
                  <Animated.View layout={sectionLayout} style={styles.section}>
                    <Text style={styles.sectionTitle} accessibilityRole="header">
                      Summary
                    </Text>
                    <View style={styles.group}>
                      {/* With one period, its average and highest are just the total again. */}
                      {counted > 1 ? (
                        <StatRow
                          label={AVERAGE[viewPeriod]}
                          value={formatPaise(average)}
                          note={`over ${over} ${UNIT[viewPeriod]}${over === 1 ? '' : 's'}`}
                        />
                      ) : null}
                      <StatRow label="Typical expense" value={formatPaise(median)} note="median" />
                      {counted > 1 ? (
                        <>
                          <StatRow
                            label="Highest"
                            value={formatPaise(values[peakIndex])}
                            note={shown[peakIndex].title}
                          />
                          <StatRow
                            label={UNIT_PLURAL[viewPeriod]}
                            value={`${activeCount} of ${counted}`}
                            note="had spending"
                          />
                        </>
                      ) : null}
                    </View>
                  </Animated.View>
                ) : null}

                {notes.length > 0 ? (
                  <Animated.View layout={sectionLayout} style={styles.section}>
                    <Text style={styles.sectionTitle} accessibilityRole="header">
                      Top notes
                    </Text>
                    <View style={styles.group}>
                      {notes.map((n) => (
                        <StatRow
                          key={n.note}
                          label={n.note}
                          value={formatPaise(n.totalPaise)}
                          note={n.count === 1 ? '1 time' : `${n.count} times`}
                        />
                      ))}
                    </View>
                  </Animated.View>
                ) : null}

                <Pressable
                  onPress={() => router.navigate('/history')}
                  style={({ pressed }) => [styles.group, styles.historyLink, pressed && styles.pressed]}
                  accessibilityRole="link"
                  accessibilityLabel="All expenses"
                >
                  <Text style={styles.historyLinkText}>All expenses</Text>
                  <Text style={styles.historyLinkChevron}>›</Text>
                </Pressable>
              </Animated.View>
            ) : failed ? (
              <LoadError
                onRetry={() => {
                  setFailed(false);
                  setAttempt(attempt + 1);
                }}
              />
            ) : null}
          </Animated.ScrollView>
        </>
      )}
    </TabPage>
  );
}

const useStyles = themed((colors) =>
  StyleSheet.create({
    scroll: { flex: 1 },
    scrollContent: { paddingHorizontal: GUTTER },
    segmented: { marginBottom: space.lg },
    chartCard: {
      backgroundColor: colors.card,
      borderRadius: radius.card,
      paddingHorizontal: space.lg,
      paddingVertical: space.md,
      marginBottom: space.xl,
    },
    summary: { marginBottom: space.lg },
    summaryLabel: { ...type.caption, color: colors.muted },
    summaryTotal: { ...type.largeTitle, color: colors.text, fontVariant: ['tabular-nums'] },
    section: { marginBottom: space.xl },
    sectionTitle: {
      ...type.label,
      color: colors.muted,
      paddingBottom: space.sm,
      paddingHorizontal: space.lg,
    },
    group: {
      backgroundColor: colors.card,
      borderRadius: radius.card,
      paddingLeft: space.lg, // left only, so the lines between rows run to the card's edge
      overflow: 'hidden',
    },
    historyLink: {
      minHeight: HIT,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      paddingRight: space.lg,
    },
    historyLinkText: { ...type.body, color: colors.text },
    historyLinkChevron: { ...type.headline, color: colors.muted },
    pressed: { opacity: 0.6 },
  }),
);
