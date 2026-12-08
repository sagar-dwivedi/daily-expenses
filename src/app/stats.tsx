import { router, useFocusEffect } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useCallback, useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { CompareCard } from '../components/CompareCard';
import { LineChart } from '../components/LineChart';
import { ScreenHeader } from '../components/ScreenHeader';
import { useDataVersion } from '../db/dataVersion';
import { firstExpenseDate, listExpensesBetween } from '../db/expenses';
import type { Expense } from '../types/expense';
import { useObserve } from '../observe';
import { colors, font } from '../theme';
import { formatPaise } from '../utils/money';
import { bucketTotals, comparisons, periodRange, spanLabel, type Period } from '../utils/stats';

const UNIT: Record<Period, string> = { day: 'day', week: 'week', year: 'year' };
const UNIT_PLURAL: Record<Period, string> = {
  day: 'Active days',
  week: 'Active weeks',
  year: 'Active years',
};

function Stat({ label, value, note }: { label: string; value: string; note?: string }) {
  return (
    <View style={styles.tile} accessible accessibilityLabel={`${label}: ${value}${note ? `, ${note}` : ''}`}>
      <Text style={styles.tileLabel} numberOfLines={2}>
        {label}
      </Text>
      <Text style={styles.tileValue} numberOfLines={1} adjustsFontSizeToFit>
        {value}
      </Text>
      {note ? (
        <Text style={styles.tileNote} numberOfLines={1}>
          {note}
        </Text>
      ) : null}
    </View>
  );
}

const PERIODS: { key: Period; label: string; title: string }[] = [
  { key: 'day', label: 'Day', title: 'Last 30 days' },
  { key: 'week', label: 'Week', title: 'Last 12 weeks' },
  { key: 'year', label: 'Year', title: 'Every year' },
];

export default function StatsScreen() {
  const db = useSQLiteContext();
  const version = useDataVersion(); // reload when rows change, e.g. a restore finishing in the background
  const insets = useSafeAreaInsets();
  const { markInteractive } = useObserve();
  const [period, setPeriod] = useState<Period>('day');
  const [firstDate, setFirstDate] = useState<Date | null>(null);
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [loaded, setLoaded] = useState(false); // avoids flashing the empty state before the first load
  const [compare, setCompare] = useState({ dayNow: 0, dayPrev: 0, weekNow: 0, weekPrev: 0 });

  // Recomputed when the period or the first expense date changes.
  const range = useMemo(() => periodRange(period, new Date(), firstDate), [period, firstDate]);

  // Reload whenever the screen gains focus, so adds and deletes show up.
  useFocusEffect(
    useCallback(() => {
      let active = true;
      (async () => {
        const first = await firstExpenseDate(db);
        const current = periodRange(period, new Date(), first);
        const rows = await listExpensesBetween(db, current.from.toISOString(), current.to.toISOString());
        if (active) {
          setFirstDate(first);
          setExpenses(rows);
          setLoaded(true);
          markInteractive();
        }
      })();
      return () => {
        active = false;
      };
      // `version` is a deliberate trigger: reload when the expense data changes.
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [db, period, markInteractive, version]),
  );

  // Comparison widget: today vs the same time last week, and this week so far vs
  // the same time 4 weeks earlier. One query covers both, then buckets split it.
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
          });
        }
      })();
      return () => {
        active = false;
      };
      // `version` is a deliberate trigger: reload when the expense data changes.
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [db, version]),
  );

  const periodTitle = PERIODS.find((p) => p.key === period)?.title ?? '';

  const values = useMemo(() => bucketTotals(expenses, range.buckets), [expenses, range]);
  const labels = range.buckets.map((b) => b.label);
  const titles = range.buckets.map((b) => b.title);
  // On the day view, the 1st of each month keeps its label so the axis shows where the month changes.
  const pinned =
    period === 'day' ? range.buckets.flatMap((b, i) => (b.start.getDate() === 1 ? [i] : [])) : [];
  const total = values.reduce((sum, v) => sum + v, 0);
  const peakIndex = values.reduce((best, v, i) => (v > values[best] ? i : best), 0);
  const hasData = total > 0;
  const activeCount = values.filter((v) => v > 0).length;
  // Average per bucket, counting empty days or months, so it's a true per-period figure.
  const average = range.buckets.length > 0 ? Math.round(total / range.buckets.length) : 0;
  // The comparison dates shown on the cards; recomputed on each render, which is cheap.
  const cmp = comparisons(new Date());

  return (
    <View style={[styles.screen, { paddingTop: insets.top + 12 }]}>
      <ScreenHeader title="Spending" />
      <ScrollView
        style={styles.scroll}
        showsVerticalScrollIndicator={false}
        alwaysBounceVertical={false}
        contentContainerStyle={{ paddingBottom: insets.bottom + 24 }}
      >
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
              <Stat label={`Avg per ${UNIT[period]}`} value={formatPaise(average)} />
              <Stat
                label="Highest"
                value={formatPaise(values[peakIndex])}
                note={range.buckets[peakIndex].title}
              />
              <Stat label={UNIT_PLURAL[period]} value={`${activeCount} of ${values.length}`} />
            </View>
          ) : null}
        </View>

        <View style={styles.card}>
          {hasData ? (
            <LineChart
              key={period}
              average={average}
              pinned={pinned}
              values={values}
              labels={labels}
              titles={titles}
              formatValue={formatPaise}
              accessibilityLabel={`${periodTitle}, total ${formatPaise(total)}`}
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

        <View style={styles.compareRow}>
          <CompareCard
            title="Today"
            subtitle={spanLabel(cmp.day.current.start, cmp.day.current.end)}
            current={compare.dayNow}
            previous={compare.dayPrev}
            previousLabel={`last week, ${spanLabel(cmp.day.previous.start, cmp.day.previous.end)}`}
          />
          <CompareCard
            title="This week so far"
            subtitle={spanLabel(cmp.week.current.start, cmp.week.current.end)}
            current={compare.weekNow}
            previous={compare.weekPrev}
            previousLabel={`4 weeks ago, ${spanLabel(cmp.week.previous.start, cmp.week.previous.end)}`}
          />
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background, paddingHorizontal: 20 },
  scroll: { flex: 1 },
  segmented: {
    flexDirection: 'row',
    backgroundColor: colors.card,
    borderRadius: 14,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.border,
    padding: 4,
    marginBottom: 20,
  },
  segment: { flex: 1, paddingVertical: 10, alignItems: 'center', borderRadius: 10 },
  segmentActive: { backgroundColor: colors.accentSoft },
  segmentText: { fontSize: 16, fontFamily: font.regular, color: colors.muted },
  segmentTextActive: { color: colors.accent, fontFamily: font.semibold },
  compareRow: { flexDirection: 'row', gap: 12, marginBottom: 16 },
  summary: { marginBottom: 16 },
  summaryLabel: {
    fontSize: 14,
    fontFamily: font.regular,
    color: colors.muted,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  summaryTotal: {
    fontSize: 32,
    fontFamily: font.bold,
    color: colors.text,
    marginTop: 4,
    fontVariant: ['tabular-nums'],
  },
  tiles: { flexDirection: 'row', gap: 10, marginTop: 14 },
  tile: {
    flex: 1,
    backgroundColor: colors.card,
    borderRadius: 16,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.border,
    padding: 12,
  },
  tileLabel: { fontSize: 14, fontFamily: font.regular, color: colors.muted },
  tileValue: {
    fontSize: 17,
    fontFamily: font.bold,
    color: colors.text,
    marginTop: 4,
    fontVariant: ['tabular-nums'],
  },
  tileNote: { fontSize: 14, fontFamily: font.regular, color: colors.muted, marginTop: 2 },
  card: {
    backgroundColor: colors.card,
    borderRadius: 20,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.border,
    padding: 16,
    marginBottom: 16,
  },
  empty: { alignItems: 'center', paddingVertical: 36 },
  emptyTitle: { fontSize: 16, fontFamily: font.semibold, color: colors.text },
  emptyButton: {
    marginTop: 16,
    backgroundColor: colors.accent,
    borderRadius: 12,
    paddingVertical: 10,
    paddingHorizontal: 18,
  },
  emptyButtonText: { color: colors.onAccent, fontSize: 16, fontFamily: font.semibold },
  emptyBody: { fontSize: 16, fontFamily: font.regular, color: colors.muted, marginTop: 4 },
});
