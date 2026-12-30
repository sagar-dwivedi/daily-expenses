import { router } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useCallback, useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View, type FlatListInstance } from 'react-native';
import Animated from 'react-native-reanimated';

import { EmptyState } from '../../components/EmptyState';
import { LoadError } from '../../components/LoadError';
import { ScrollToTop } from '../../components/ScrollToTop';
import { TabHeader } from '../../components/ScreenHeader';
import { TabPage } from '../../components/TabPage';
import { useDataVersion } from '../../db/dataVersion';
import { firstExpenseDate, listExpensesBetween } from '../../db/expenses';
import { Observe } from '../../observe';
import { GUTTER, font, HIT, radius, space, type, themed, useColors } from '../../theme';
import { monthItems, type HistoryItem } from '../../utils/history';
import { countLabel, formatPaise } from '../../utils/money';

const timeFormat = new Intl.DateTimeFormat(undefined, { hour: 'numeric', minute: '2-digit' });

const monthStartOf = (d: Date) => new Date(d.getFullYear(), d.getMonth(), 1);
const previousMonth = (d: Date) => new Date(d.getFullYear(), d.getMonth() - 1, 1);

// Every expense, newest first, one month at a time: a month is loaded when you scroll to the end of
// the list, so years of history stay fast and every day and month total is exact (a page cut through
// the middle of a day would give a partial one).
export default function HistoryScreen() {
  const styles = useStyles();
  const colors = useColors();
  const db = useSQLiteContext();
  const version = useDataVersion(); // a restore landing in the background reloads the list
  const scroller = useRef<FlatListInstance>(null);
  const [items, setItems] = useState<HistoryItem[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [done, setDone] = useState(false);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0); // goes up on Try again
  const next = useRef<Date | null>(null); // the next month to load; null once the first expense's month is done
  const floor = useRef<Date | null>(null); // the month of the first expense
  const oldest = useRef<Date | null>(null); // the oldest month on screen, so a reload covers the same ground
  const busy = useRef(false);
  const generation = useRef(0); // bumped on every reload, so a slow load can't land on the new list

  // Loads whole months from `month` back: at least as far as `through`, and then on past months with
  // nothing in them, so one load always brings something (or reaches the first expense).
  const collect = useCallback(
    async (month: Date, first: Date, through: Date | null) => {
      const now = new Date();
      const found: HistoryItem[] = [];
      let last = month;
      while (month >= first && (found.length === 0 || (through && month >= through))) {
        const to = new Date(month.getFullYear(), month.getMonth() + 1, 1);
        const rows = await listExpensesBetween(db, month.toISOString(), to.toISOString());
        if (rows.length > 0) found.push(...monthItems(month, rows, now));
        last = month;
        month = previousMonth(month);
      }
      return { found, last, next: month >= first ? month : null };
    },
    [db],
  );

  const loadMore = useCallback(async () => {
    if (busy.current || !next.current || !floor.current) return;
    busy.current = true;
    const gen = generation.current;
    try {
      const page = await collect(next.current, floor.current, null);
      if (gen !== generation.current) return;
      next.current = page.next;
      oldest.current = page.last;
      setItems((prev) => [...prev, ...page.found]);
      setDone(!page.next);
    } catch (e) {
      Observe.reportError(e); // the list stays as it is; scrolling to the end tries again
    } finally {
      if (gen === generation.current) busy.current = false;
    }
  }, [collect]);

  // The first load, and a reload whenever the data changes. A reload fetches every month already on
  // screen and swaps them in together, so the list keeps its scroll position.
  useEffect(() => {
    const gen = ++generation.current;
    busy.current = true;
    (async () => {
      const first = await firstExpenseDate(db);
      const start = first && monthStartOf(first);
      const page = start && (await collect(monthStartOf(new Date()), start, oldest.current));
      if (gen !== generation.current) return;
      floor.current = start;
      next.current = page?.next ?? null;
      oldest.current = page?.last ?? null;
      setItems(page?.found ?? []);
      setDone(!page?.next);
      setLoaded(true);
    })()
      .catch((e) => {
        Observe.reportError(e);
        if (gen === generation.current) setFailed(true); // shown only while there is no list to keep
      })
      .finally(() => {
        if (gen === generation.current) busy.current = false;
      });
  }, [db, version, attempt, collect]);

  return (
    <TabPage title="History">
      {({ onScroll, room }) => (
        <>
          <ScrollToTop target={scroller} />
          <Animated.FlatList
            ref={scroller}
            ListHeaderComponent={<TabHeader title="History" />}
            onScroll={onScroll}
            data={items}
            keyExtractor={(item) => item.key}
            renderItem={({ item }) => <Row item={item} />}
            onEndReached={loadMore}
            onEndReachedThreshold={0.6}
            showsVerticalScrollIndicator={false}
            contentContainerStyle={[styles.content, room]}
            ListEmptyComponent={
              loaded ? (
                <EmptyState title="No Expenses" body="Everything you log will be listed here.">
                  <Pressable
                    onPress={() => router.navigate('/')}
                    style={styles.emptyButton}
                    accessibilityRole="button"
                    accessibilityLabel="Add an expense"
                  >
                    <Text style={styles.emptyButtonText}>Add an expense</Text>
                  </Pressable>
                </EmptyState>
              ) : failed ? (
                <LoadError
                  onRetry={() => {
                    setFailed(false);
                    setAttempt(attempt + 1);
                  }}
                />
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
        </>
      )}
    </TabPage>
  );
}

function Row({ item }: { item: HistoryItem }) {
  const styles = useStyles();
  if (item.kind === 'month') {
    return (
      <View style={styles.month} accessible accessibilityRole="header">
        <View>
          <Text style={styles.monthLabel}>{item.label}</Text>
          <Text style={styles.monthCount}>{countLabel(item.count)}</Text>
        </View>
        <Text style={styles.monthTotal}>{formatPaise(item.totalPaise)}</Text>
      </View>
    );
  }
  // As on Today: the date and its total above a card of that day's expenses. A single expense already
  // shows the day's total.
  const count = item.expenses.length;
  return (
    <View style={styles.day}>
      <View
        style={styles.dayHeader}
        accessible
        accessibilityRole="header"
        accessibilityLabel={`${item.label}, ${countLabel(count)}, ${formatPaise(item.totalPaise)}`}
      >
        <Text style={styles.dayLabel}>{item.label}</Text>
        {count > 1 ? <Text style={styles.dayTotal}>{formatPaise(item.totalPaise)}</Text> : null}
      </View>
      <View style={styles.card}>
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
    </View>
  );
}

const useStyles = themed((colors) =>
  StyleSheet.create({
    content: { paddingHorizontal: GUTTER },
    month: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'baseline',
      paddingTop: space.xl,
    },
    monthLabel: { ...type.title2, color: colors.text },
    monthCount: { ...type.caption, color: colors.muted },
    // Totals are plain text: the accent is kept for things you can tap or have selected.
    monthTotal: { ...type.headline, color: colors.text, fontVariant: ['tabular-nums'] },
    day: { marginTop: space.xl },
    dayHeader: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      paddingHorizontal: space.lg,
      paddingBottom: space.sm,
    },
    dayLabel: { ...type.label, color: colors.muted },
    dayTotal: { ...type.label, color: colors.muted, fontVariant: ['tabular-nums'] },
    // Padded on the left only, so the lines between rows run to the card's edge.
    card: { backgroundColor: colors.card, borderRadius: radius.card, paddingLeft: space.lg },
    row: { flexDirection: 'row', alignItems: 'center', paddingVertical: space.md, paddingRight: space.lg },
    rowDivider: { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.border },
    rowMain: { flex: 1, marginRight: space.md },
    rowDescription: { ...type.body, color: colors.text },
    rowDescriptionEmpty: { color: colors.muted },
    rowTime: { ...type.caption, color: colors.muted },
    rowAmount: { ...type.body, fontFamily: font.semibold, color: colors.text, fontVariant: ['tabular-nums'] },
    footer: { paddingVertical: space.xl },
    end: { ...type.caption, color: colors.muted, textAlign: 'center', paddingVertical: space.xl },
    emptyButton: {
      marginTop: space.lg,
      minHeight: HIT,
      justifyContent: 'center',
      backgroundColor: colors.accentFill,
      borderRadius: radius.pill,
      paddingHorizontal: space.xl,
    },
    emptyButtonText: { ...type.label, color: colors.onAccent },
  }),
);
