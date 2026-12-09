import { router, useFocusEffect } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useCallback, useMemo, useRef, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { CompareCard } from '../components/CompareCard';
import { StatTile } from '../components/StatTile';
import { LineChart } from '../components/LineChart';
import { ScreenHeader } from '../components/ScreenHeader';
import { useDataVersion } from '../db/dataVersion';
import { firstExpenseDate, listExpensesBetween } from '../db/expenses';
import type { Expense } from '../types/expense';
import { Observe, useObserve } from '../observe';
import { colors, font, radius, space } from '../theme';
import { formatPaise } from '../utils/money';
import {
  bucketsSince,
  bucketTotals,
  comparisons,
  periodRange,
  spanLabel,
  topNotes,
  type Period,
} from '../utils/stats';

const UNIT: Record<Period, string> = { day: 'day', week: 'week', year: 'month' };
const UNIT_PLURAL: Record<Period, string> = {
  day: 'Active days',
  week: 'Active weeks',
  year: 'Active months',
};

const PERIODS: { key: Period; label: string; title: string }[] = [
  { key: 'day', label: 'Day', title: 'Last 30 days' },
  { key: 'week', label: 'Week', title: 'Last 12 weeks' },
  { key: 'year', label: 'Year', title: 'Last 12 months' },
];

export default function StatsScreen() {
  const db = useSQLiteContext();
  const version = useDataVersion(); // reload when rows change, e.g. a restore finishing in the background
  const insets = useSafeAreaInsets();
  const { markInteractive } = useObserve();
  const [period, setPeriod] = useState<Period>('day');
  // The period `expenses` was loaded for. Everything drawn follows this, not `period`, so tapping a tab
  // never shows the old rows bucketed into the new period for the frames before the query returns.
  const [viewPeriod, setViewPeriod] = useState<Period>('day');
  const [firstDate, setFirstDate] = useState<Date | null>(null);
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [chartActive, setChartActive] = useState(false); // a finger is dragging on the chart: pause page scrolling
  const [loaded, setLoaded] = useState(false); // avoids flashing the empty state before the first load
  // The comparison cards' totals and the dates they cover, set together so they always agree.
  const [compare, setCompare] = useState(() => ({
    dayNow: 0,
    dayPrev: 0,
    weekNow: 0,
    weekPrev: 0,
    dates: comparisons(new Date()),
  }));
  // The first expense date only changes when rows do, so a period tab switch reuses it.
  const firstCache = useRef<{ version: number; date: Date | null } | null>(null);

  // Recomputed when the period or the first expense date changes.
  const range = useMemo(() => periodRange(viewPeriod, new Date()), [viewPeriod]);

  // Reload whenever the screen gains focus, so adds and deletes show up.
  useFocusEffect(
    useCallback(() => {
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
          setViewPeriod(period);
          setLoaded(true);
          markInteractive();
        }
      })().catch((e) => Observe.reportError(e)); // a failed load leaves the screen as it was
      return () => {
        active = false;
      };
    }, [db, period, markInteractive, version]),
  );

  // Comparison widget: today vs the same time last week, and this week so far vs
  // the same point of last week. One query covers both, then buckets split it.
  useFocusEffect(
    useCallback(() => {
      let active = true;
      (async () => {
        const now = new Date();
        const c = comparisons(now);
        const rows = await listExpensesBetween(db, c.week.previous.start.toISOString(), now.toISOString());
        const sum = (span: { start: Date; end: Date }) =>
          bucketTotals(rows, [{ label: '', title: '', ...span }])[0];
        if (active) {
          setCompare({
            dayNow: sum(c.day.current),
            dayPrev: sum(c.day.previous),
            weekNow: sum(c.week.current),
            weekPrev: sum(c.week.previous),
            dates: c,
          });
        }
      })().catch((e) => Observe.reportError(e)); // a failed load leaves the screen as it was
      return () => {
        active = false;
      };
      // `version` is a deliberate trigger: reload when the expense data changes.
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [db, version]),
  );

  const periodTitle = PERIODS.find((p) => p.key === viewPeriod)?.title ?? '';

  const values = useMemo(() => bucketTotals(expenses, range.buckets), [expenses, range]);
  const labels = range.buckets.map((b) => b.label);
  const titles = range.buckets.map((b) => b.title);
  // On the day view, the 1st of each month keeps its label so the axis shows where the month changes.
  const pinned =
    viewPeriod === 'day' ? range.buckets.flatMap((b, i) => (b.start.getDate() === 1 ? [i] : [])) : [];
  const total = values.reduce((sum, v) => sum + v, 0);
  const peakIndex = values.reduce((best, v, i) => (v > values[best] ? i : best), 0);
  const hasData = total > 0;
  // Averages cover only the period since the first expense: someone who started three days ago
  // has three days of history, not thirty, and empty days before that aren't zero-spend days.
  const counted = bucketsSince(range.buckets, firstDate).length;
  const activeCount = values.filter((v) => v > 0).length;
  // Per-period figure, still counting empty days since the start.
  const average = counted > 0 ? Math.round(total / counted) : 0;
  const cmp = compare.dates;
  const notes = useMemo(() => topNotes(expenses), [expenses]);

  return (
    <View style={[styles.screen, { paddingTop: insets.top + space.md, paddingBottom: insets.bottom }]}>
      <ScreenHeader title="Spending" />
      <ScrollView
        style={styles.scroll}
        showsVerticalScrollIndicator={false}
        scrollEnabled={!chartActive}
        alwaysBounceVertical={false}
        contentContainerStyle={{ paddingBottom: space.xxl }}
      >
        <View style={styles.compareRow}>
          <CompareCard
            title="Today"
            subtitle={spanLabel(cmp.day.current.start, cmp.day.current.end)}
            current={compare.dayNow}
            previous={compare.dayPrev}
            baseline="last week"
            baselineSpan={spanLabel(cmp.day.previous.start, cmp.day.previous.end)}
          />
          <CompareCard
            title="This week"
            subtitle={spanLabel(cmp.week.current.start, cmp.week.current.end)}
            current={compare.weekNow}
            previous={compare.weekPrev}
            baseline="last week"
            baselineSpan={spanLabel(cmp.week.previous.start, cmp.week.previous.end)}
          />
        </View>

        <View style={styles.segmented}>
          {PERIODS.map((p) => {
            const active = p.key === period;
            return (
              <Pressable
                key={p.key}
                onPress={() => setPeriod(p.key)}
                style={[styles.segment, active && styles.segmentActive]}
                accessibilityRole="button"
                accessibilityState={{ selected: active }}
              >
                <Text style={[styles.segmentText, active && styles.segmentTextActive]}>{p.label}</Text>
              </Pressable>
            );
          })}
        </View>

        <View style={styles.summary}>
          <Text style={styles.summaryLabel}>{periodTitle}</Text>
          <Text style={styles.summaryTotal}>{formatPaise(total)}</Text>
          {hasData ? (
            <View style={styles.tiles}>
              <StatTile
                label={`Avg per ${UNIT[viewPeriod]}`}
                value={formatPaise(average)}
                note={`over ${counted} ${UNIT[viewPeriod]}${counted === 1 ? '' : 's'}`}
              />
              <StatTile
                label="Highest"
                value={formatPaise(values[peakIndex])}
                note={range.buckets[peakIndex].title}
              />
              <StatTile
                label={UNIT_PLURAL[viewPeriod]}
                value={`${activeCount} of ${counted}`}
                note={`${Math.round((activeCount / Math.max(counted, 1)) * 100)}% had spending`}
              />
            </View>
          ) : null}
        </View>

        <View style={styles.card}>
          {hasData ? (
            <LineChart
              key={viewPeriod}
              average={average}
              pinned={pinned}
              onActiveChange={setChartActive}
              values={values}
              labels={labels}
              titles={titles}
              formatValue={formatPaise}
              accessibilityLabel={`${periodTitle}, total ${formatPaise(total)}, average ${formatPaise(average)} per ${UNIT[viewPeriod]}, highest ${formatPaise(values[peakIndex])} on ${range.buckets[peakIndex].title}`}
            />
          ) : !loaded ? (
            <View style={styles.empty} />
          ) : (
            <View style={styles.empty}>
              <Text style={styles.emptyTitle}>No spending in this view</Text>
              <Text style={styles.emptyBody}>Expenses you add will appear here.</Text>
              <Pressable
                onPress={() => router.back()}
                style={styles.emptyButton}
                accessibilityRole="button"
                accessibilityLabel="Go back and add an expense"
              >
                <Text style={styles.emptyButtonText}>Add an expense</Text>
              </Pressable>
            </View>
          )}
        </View>

        {notes.length > 0 ? (
          <View style={styles.card}>
            <Text style={styles.notesTitle}>Top notes</Text>
            {notes.map((n) => (
              <View
                key={n.note}
                style={styles.noteRow}
                accessible
                accessibilityLabel={`${n.note}: ${formatPaise(n.totalPaise)}, ${n.count} ${n.count === 1 ? 'expense' : 'expenses'}`}
              >
                <View style={styles.noteText}>
                  <Text style={styles.noteName} numberOfLines={1}>
                    {n.note}
                  </Text>
                  <Text style={styles.noteCount}>{n.count === 1 ? '1 time' : `${n.count} times`}</Text>
                </View>
                <Text style={styles.noteTotal}>{formatPaise(n.totalPaise)}</Text>
              </View>
            ))}
          </View>
        ) : null}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background, paddingHorizontal: space.xl },
  scroll: { flex: 1 },
  segmented: {
    flexDirection: 'row',
    backgroundColor: colors.card,
    borderRadius: radius.control,
    borderWidth: 1,
    borderColor: colors.border,
    padding: space.xs,
    marginBottom: space.xl,
  },
  segment: { flex: 1, paddingVertical: 10, alignItems: 'center', borderRadius: 10 },
  segmentActive: { backgroundColor: colors.accentSoft },
  segmentText: { fontSize: 16, fontFamily: font.regular, color: colors.muted },
  segmentTextActive: { color: colors.accent, fontFamily: font.semibold },
  compareRow: { flexDirection: 'row', gap: space.md, marginBottom: space.lg },
  summary: { marginBottom: space.lg },
  summaryLabel: { fontSize: 13, lineHeight: 18, fontFamily: font.semibold, color: colors.muted },
  summaryTotal: {
    fontSize: 32,
    fontFamily: font.bold,
    color: colors.text,
    marginTop: space.xs,
    fontVariant: ['tabular-nums'],
  },
  tiles: { flexDirection: 'row', gap: space.md, marginTop: space.md },
  card: {
    backgroundColor: colors.card,
    borderRadius: radius.card,
    borderWidth: 1,
    borderColor: colors.border,
    padding: space.lg,
    marginBottom: space.lg,
  },
  empty: { alignItems: 'center', paddingVertical: 36 },
  emptyTitle: { fontSize: 16, fontFamily: font.semibold, color: colors.text },
  emptyButton: {
    marginTop: space.lg,
    backgroundColor: colors.accent,
    borderRadius: 12,
    paddingVertical: 10,
    paddingHorizontal: 18,
  },
  emptyButtonText: { color: colors.onAccent, fontSize: 16, fontFamily: font.semibold },
  notesTitle: {
    fontSize: 13,
    lineHeight: 18,
    fontFamily: font.semibold,
    color: colors.muted,
    marginBottom: space.sm,
  },
  noteRow: { flexDirection: 'row', alignItems: 'center', gap: space.md, paddingVertical: space.sm },
  noteText: { flex: 1 },
  noteName: { fontSize: 16, fontFamily: font.semibold, color: colors.text },
  noteCount: { fontSize: 14, fontFamily: font.regular, color: colors.muted, marginTop: 2 },
  noteTotal: { fontSize: 16, fontFamily: font.bold, color: colors.text, fontVariant: ['tabular-nums'] },
  emptyBody: { fontSize: 16, fontFamily: font.regular, color: colors.muted, marginTop: space.xs },
});
