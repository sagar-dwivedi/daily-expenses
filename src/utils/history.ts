import type { Expense } from '../types/expense';

// Local calendar day, e.g. "2026-12-08". Not toISOString: that is UTC and would shift the day.
export function dayKey(d: Date): string {
  const p = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}

// How long until the next local day starts.
export function msToNextDay(now: Date): number {
  return new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1).getTime() - now.getTime();
}

export type HistoryItem =
  | { kind: 'month'; key: string; label: string; totalPaise: number; count: number }
  | { kind: 'day'; key: string; label: string; totalPaise: number; expenses: Expense[] };

const monthFormat = new Intl.DateTimeFormat(undefined, { month: 'long', year: 'numeric' });
const dayFormat = new Intl.DateTimeFormat(undefined, { weekday: 'short', day: 'numeric', month: 'short' });
const dateFormat = new Intl.DateTimeFormat(undefined, { day: 'numeric', month: 'short' });

function dayLabel(day: Date, now: Date) {
  const yesterday = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1);
  // The relative name hides the date, so it is kept alongside.
  if (dayKey(day) === dayKey(now)) return `Today, ${dateFormat.format(day)}`;
  if (dayKey(day) === dayKey(yesterday)) return `Yesterday, ${dateFormat.format(day)}`;
  return dayFormat.format(day);
}

// One month's expenses (newest first, as the database returns them) as a flat list for a FlatList:
// a month header with its total, then one item per day holding its label, total and expenses.
export function monthItems(monthStart: Date, expenses: Expense[], now: Date): HistoryItem[] {
  const total = expenses.reduce((sum, e) => sum + e.amountPaise, 0);
  const items: HistoryItem[] = [
    {
      kind: 'month',
      key: `m-${dayKey(monthStart)}`,
      label: monthFormat.format(monthStart),
      totalPaise: total,
      count: expenses.length,
    },
  ];
  let i = 0;
  while (i < expenses.length) {
    const day = new Date(expenses[i].createdAt);
    const key = dayKey(day);
    const end = expenses.findIndex((e, j) => j >= i && dayKey(new Date(e.createdAt)) !== key);
    const group = expenses.slice(i, end === -1 ? undefined : end);
    items.push({
      kind: 'day',
      key: `d-${key}`,
      label: dayLabel(day, now),
      totalPaise: group.reduce((sum, e) => sum + e.amountPaise, 0),
      expenses: group,
    });
    i += group.length;
  }
  return items;
}
