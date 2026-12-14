import { router } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useCallback, useEffect, useRef, useState } from 'react';
import { ActivityIndicator, FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ScreenHeader } from '../components/ScreenHeader';
import { useDataVersion } from '../db/dataVersion';
import { firstExpenseDate, listExpensesBetween } from '../db/expenses';
import { Observe } from '../observe';
import { colors, font, HIT, radius, space, type } from '../theme';
import { monthItems, type HistoryItem } from '../utils/history';
import { formatPaise } from '../utils/money';

const timeFormat = new Intl.DateTimeFormat(undefined, { hour: 'numeric', minute: '2-digit' });

const monthStartOf = (d: Date) => new Date(d.getFullYear(), d.getMonth(), 1);
const previousMonth = (d: Date) => new Date(d.getFullYear(), d.getMonth() - 1, 1);

// Every expense, newest first, one month at a time: a month is loaded when you scroll to the end of
// the list, so years of history stay fast and every day and month total is exact (a page cut through
// the middle of a day would give a partial one).
export default function HistoryScreen() {
  const db = useSQLiteContext();
  const version = useDataVersion(); // a restore landing in the background starts the list over
  const insets = useSafeAreaInsets();
  const [items, setItems] = useState<HistoryItem[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [done, setDone] = useState(false);
  const next = useRef<Date | null>(null); // the next month to load; null once the first expense's month is done
  const floor = useRef<Date | null>(null); // the month of the first expense
  const busy = useRef(false);
  const generation = useRef(0); // bumped on every restart, so a slow load can't land on the new list

  const loadMore = useCallback(async () => {
    if (busy.current || !next.current || !floor.current) return;
    busy.current = true;
    const gen = generation.current;
    try {
      let month = next.current;
      const now = new Date();
      const found: HistoryItem[] = [];
      // Skip months with nothing in them, so one load always brings something (or reaches the end).
      while (month >= floor.current && found.length === 0) {
        const to = new Date(month.getFullYear(), month.getMonth() + 1, 1);
        const rows = await listExpensesBetween(db, month.toISOString(), to.toISOString());
        if (rows.length > 0) found.push(...monthItems(month, rows, now));
        month = previousMonth(month);
      }
      if (gen !== generation.current) return;
      next.current = month >= floor.current ? month : null;
      setItems((prev) => [...prev, ...found]);
      if (!next.current) setDone(true);
    } catch (e) {
      Observe.reportError(e); // the list stays as it is; scrolling to the end tries again
    } finally {
      if (gen === generation.current) busy.current = false;
    }
  }, [db]);

  useEffect(() => {
    const gen = ++generation.current;
    busy.current = false;
    (async () => {
      const first = await firstExpenseDate(db);
      if (gen !== generation.current) return;
      setItems([]);
      if (!first) {
        next.current = floor.current = null;
        setDone(true);
        setLoaded(true);
        return;
      }
      floor.current = monthStartOf(first);
      next.current = monthStartOf(new Date());
      setDone(false);
      await loadMore();
      if (gen === generation.current) setLoaded(true);
    })().catch((e) => Observe.reportError(e));
  }, [db, version, loadMore]);

  return (
    <View style={[styles.screen, { paddingTop: insets.top + space.md, paddingBottom: insets.bottom }]}>
      <ScreenHeader title="History" />
      <FlatList
        data={items}
        keyExtractor={(item) => item.key}
        renderItem={({ item }) => <Row item={item} />}
        onEndReached={loadMore}
        onEndReachedThreshold={0.6}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: space.xxl }}
        ListEmptyComponent={
          loaded ? (
            <View style={styles.empty}>
              <Text style={styles.emptyTitle}>No expenses yet</Text>
              <Text style={styles.emptyBody}>Everything you log will be listed here.</Text>
              <Pressable
                onPress={() => router.back()}
                style={styles.emptyButton}
                accessibilityRole="button"
                accessibilityLabel="Go back and add an expense"
              >
                <Text style={styles.emptyButtonText}>Add an expense</Text>
              </Pressable>
            </View>
          ) : undefined
        }
        ListFooterComponent={
          !loaded || items.length === 0 ? undefined : done ? (
            <Text style={styles.end}>The start of your history</Text>
          ) : (
            <ActivityIndicator color={colors.muted} style={styles.footer} />
          )
        }
      />
    </View>
  );
}

function Row({ item }: { item: HistoryItem }) {
  if (item.kind === 'month') {
    return (
      <View style={styles.month} accessible accessibilityRole="header">
        <View>
          <Text style={styles.monthLabel}>{item.label}</Text>
          <Text style={styles.monthCount}>{item.count === 1 ? '1 expense' : `${item.count} expenses`}</Text>
        </View>
        <Text style={styles.monthTotal}>{formatPaise(item.totalPaise)}</Text>
      </View>
    );
  }
  // One card per day: the date and its total on top, then each expense, so a day reads as a unit.
  return (
    <View style={styles.day}>
      <View style={styles.dayHeader} accessible accessibilityRole="header">
        <View style={styles.dayTitle}>
          <Text style={styles.dayLabel}>{item.label}</Text>
          <Text style={styles.dayCount}>
            {item.expenses.length === 1 ? '1 expense' : `${item.expenses.length} expenses`}
          </Text>
        </View>
        <Text style={styles.dayTotal}>{formatPaise(item.totalPaise)}</Text>
      </View>
      {item.expenses.map((expense, i) => {
        const time = timeFormat.format(new Date(expense.createdAt));
        return (
          <View
            key={expense.id}
            style={[styles.row, i > 0 && styles.rowDivider]}
            accessible
            accessibilityLabel={`${expense.description || 'No description'}, ${formatPaise(expense.amountPaise)}, ${time}`}
          >
            <View style={styles.rowMain}>
              <Text
                style={[styles.rowDescription, !expense.description && styles.rowDescriptionEmpty]}
                numberOfLines={1}
              >
                {expense.description || 'No description'}
              </Text>
              <Text style={styles.rowTime}>{time}</Text>
            </View>
            <Text style={styles.rowAmount}>{formatPaise(expense.amountPaise)}</Text>
          </View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background, paddingHorizontal: space.xl },
  month: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'baseline',
    paddingTop: space.xl,
  },
  monthLabel: { ...type.title, color: colors.text },
  monthCount: { ...type.caption, color: colors.muted },
  monthTotal: { ...type.label, color: colors.accent, fontVariant: ['tabular-nums'] },
  day: {
    backgroundColor: colors.card,
    borderRadius: radius.control,
    paddingHorizontal: space.lg,
    marginTop: space.md,
  },
  dayHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: space.md,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.border,
  },
  dayTitle: { flex: 1, marginRight: space.md },
  dayLabel: { ...type.headline, color: colors.text },
  dayCount: { ...type.caption, color: colors.muted },
  dayTotal: { ...type.headline, color: colors.accent, fontVariant: ['tabular-nums'] },
  row: { flexDirection: 'row', alignItems: 'center', paddingVertical: space.md },
  rowDivider: { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.border },
  rowMain: { flex: 1, marginRight: space.md },
  rowDescription: { ...type.body, color: colors.text },
  rowDescriptionEmpty: { color: colors.muted },
  rowTime: { ...type.caption, color: colors.muted },
  rowAmount: { ...type.body, fontFamily: font.semibold, color: colors.text, fontVariant: ['tabular-nums'] },
  empty: { alignItems: 'center', paddingVertical: 48, paddingHorizontal: space.xxl },
  emptyTitle: { ...type.headline, color: colors.text },
  emptyBody: { ...type.body, color: colors.muted, marginTop: space.xs, textAlign: 'center' },
  footer: { paddingVertical: space.xl },
  end: { ...type.caption, color: colors.muted, textAlign: 'center', paddingVertical: space.xl },
  emptyButton: {
    marginTop: space.lg,
    minHeight: HIT,
    justifyContent: 'center',
    backgroundColor: colors.accent,
    borderRadius: radius.control,
    paddingHorizontal: space.xl,
  },
  emptyButtonText: { ...type.label, color: colors.onAccent },
});
