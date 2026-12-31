import type { Expense } from '../types/expense';

export type Period = 'day' | 'week' | 'year';

const DAYS_SHOWN = 30;
const WEEKS_SHOWN = 12;
const MONTHS_SHOWN = 12;

// label is the short x-axis text; title is the full text for tooltips and lists.
type Bucket = { label: string; title: string; start: Date; end: Date };

type PeriodRange = { from: Date; to: Date; buckets: Bucket[] };

// The series each tab plots: the last 30 days, the last 12 weeks (Monday start),
// and the last 12 months.
export function periodRange(period: Period, now: Date): PeriodRange {
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());

  if (period === 'day') {
    const first = addDays(today, -(DAYS_SHOWN - 1));
    return buckets(first, DAYS_SHOWN, 1, dayAxisLabel, dayLabel);
  }

  if (period === 'week') {
    const monday = mondayOf(today);
    const first = addDays(monday, -7 * (WEEKS_SHOWN - 1));
    return buckets(first, WEEKS_SHOWN, 7, dayLabel, spanLabel);
  }

  // The last 12 months, ending with this one: always twelve points, however long you've used the app.
  const monthBuckets = Array.from({ length: MONTHS_SHOWN }, (_, i) => {
    const start = new Date(now.getFullYear(), now.getMonth() - (MONTHS_SHOWN - 1 - i), 1);
    return {
      label: start.toLocaleString(undefined, { month: 'short' }),
      title: `${start.toLocaleString(undefined, { month: 'short' })} ${start.getFullYear()}`,
      start,
      end: new Date(start.getFullYear(), start.getMonth() + 1, 1),
    };
  });
  return { from: monthBuckets[0].start, to: monthBuckets[MONTHS_SHOWN - 1].end, buckets: monthBuckets };
}

// Consecutive buckets of `step` days each, starting at `first`.
function buckets(
  first: Date,
  count: number,
  step: number,
  axisLabelFor: (d: Date) => string,
  titleFor: (start: Date, end: Date) => string,
): PeriodRange {
  const list = Array.from({ length: count }, (_, i) => {
    const start = addDays(first, i * step);
    const end = addDays(start, step);
    return {
      label: axisLabelFor(start),
      title: titleFor(start, end),
      start,
      end,
    };
  });
  return { from: list[0].start, to: list[list.length - 1].end, buckets: list };
}

// Date arithmetic via the Date constructor, so month and year rollovers are handled.
function addDays(d: Date, days: number): Date {
  return new Date(d.getFullYear(), d.getMonth(), d.getDate() + days);
}

// The Monday on or before `day`. getDay() is 0 for Sunday, so shift to make Monday the week's start.
function mondayOf(day: Date): Date {
  return addDays(day, -((day.getDay() + 6) % 7));
}

function dayLabel(d: Date): string {
  return `${d.getDate()} ${d.toLocaleString(undefined, { month: 'short' })}`;
}

// Human date range for a half-open span, e.g. "7–9 Dec" or "30 Nov – 2 Dec".
// The end is exclusive, so the last covered day is one millisecond before it.
export function spanLabel(start: Date, end: Date): string {
  const last = new Date(end.getTime() - 1);
  // Built from parts (not toLocaleDateString) so every device gives "8 Dec", never "Dec 8".
  if (start.toDateString() === last.toDateString()) return dayLabel(start);
  if (start.getMonth() === last.getMonth()) {
    return `${start.getDate()}–${dayLabel(last)}`;
  }
  return `${dayLabel(start)} – ${dayLabel(last)}`;
}

// Axis text for daily points: the day number, with the month name at the start
// of a month so the reader can tell where each month begins.
function dayAxisLabel(d: Date): string {
  return d.getDate() === 1 ? dayLabel(d) : String(d.getDate());
}

const DAY_MS = 24 * 60 * 60 * 1000;

// Comparisons up to "now", time-aligned so a partial period is compared with the
// same part of the earlier one: today vs the same time last week, and this week
// so far vs the same point of last week.
export function comparisons(now: Date) {
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const monday = mondayOf(today);
  return {
    day: {
      current: { start: today, end: now },
      previous: {
        start: addDays(today, -7),
        end: new Date(now.getTime() - 7 * DAY_MS),
      },
    },
    week: {
      current: { start: monday, end: now },
      previous: {
        start: addDays(monday, -7),
        end: new Date(now.getTime() - 7 * DAY_MS),
      },
    },
  };
}

// Whether an earlier span can be compared with: only if you were already logging when it began, or
// days before the first expense would read as ₹0 spent.
export function isComparable(previous: { start: Date }, firstExpense: Date | null): boolean {
  if (!firstExpense) return false;
  const firstDay = new Date(firstExpense.getFullYear(), firstExpense.getMonth(), firstExpense.getDate());
  return firstDay.getTime() <= previous.start.getTime();
}

// Sums paise per bucket. Buckets are half-open: start <= createdAt < end.
// One pass over the expenses, binary-searching the (sorted, contiguous) buckets for each.
export function bucketTotals(expenses: Expense[], buckets: Bucket[]): number[] {
  const starts = buckets.map((b) => b.start.getTime());
  const totals = buckets.map(() => 0);
  for (const e of expenses) {
    const t = new Date(e.createdAt).getTime();
    let lo = 0;
    let hi = starts.length - 1;
    while (lo < hi) {
      const mid = (lo + hi + 1) >> 1;
      if (starts[mid] <= t) lo = mid;
      else hi = mid - 1;
    }
    if (t >= starts[lo] && t < buckets[lo].end.getTime()) totals[lo] += e.amountPaise;
  }
  return totals;
}

// The buckets that count towards averages: those that end after the first expense. Days before
// you started logging aren't zero-spend days, so including them would shrink "avg per day" and
// "active days" for anyone with less than a full window of history. Before any expense, none count.
export function bucketsSince(buckets: Bucket[], firstExpense: Date | null): Bucket[] {
  if (!firstExpense) return [];
  return buckets.filter((b) => b.end.getTime() > firstExpense.getTime());
}

// The average over the last `counted` totals, empty ones included, and how many it covers. The last
// one is the current day, week or month: it isn't over yet, so counting it would pull the average
// down. It is used only when there is nothing else.
export function averagePerPeriod(totals: number[], counted: number): { average: number; over: number } {
  if (counted === 0) return { average: 0, over: 0 };
  const span = totals.slice(-counted);
  const finished = span.length > 1 ? span.slice(0, -1) : span;
  const sum = finished.reduce((acc, v) => acc + v, 0);
  return { average: Math.round(sum / finished.length), over: finished.length };
}

// The middle expense amount (mean of the two middle ones for an even count); 0 when empty.
// Unlike the average it isn't dragged up by a few large expenses, so it shows a typical one.
export function medianPaise(expenses: Expense[]): number {
  if (expenses.length === 0) return 0;
  const sorted = expenses.map((e) => e.amountPaise).sort((a, b) => a - b);
  const mid = sorted.length >> 1;
  return sorted.length % 2 ? sorted[mid] : Math.round((sorted[mid - 1] + sorted[mid]) / 2);
}

type NoteTotal = { note: string; count: number; totalPaise: number };

// Spending grouped by note ("Chai", "Auto"), biggest first. Notes are matched ignoring case and
// surrounding spaces; expenses without a note are left out. The first spelling seen is shown.
export function topNotes(expenses: Expense[], limit = 5): NoteTotal[] {
  const groups = new Map<string, NoteTotal>();
  for (const e of expenses) {
    const note = e.description.trim();
    if (!note) continue;
    // Ignore spaces and a plural "s", so "Haircut" and "Hair cut" group together, as do "Snack" and "snacks".
    // ponytail: naive plural strip (needs 3 non-s letters before the s, so "bus"/"glass" are safe);
    // a category field is the real fix.
    const key = note
      .toLowerCase()
      .replace(/\s+/g, '')
      .replace(/([^s]{3})s$/, '$1');
    const g = groups.get(key);
    if (g) {
      g.count += 1;
      g.totalPaise += e.amountPaise;
    } else {
      groups.set(key, { note, count: 1, totalPaise: e.amountPaise });
    }
  }
  return [...groups.values()].sort((a, b) => b.totalPaise - a.totalPaise).slice(0, limit);
}
