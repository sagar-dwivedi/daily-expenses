import type { Expense } from '../types/expense';
import { bucketTotals, comparisons, periodRange, spanLabel } from './stats';

// Wednesday 9 December 2026 (month is 0-based).
const now = new Date(2026, 11, 9, 14, 0);

describe('periodRange', () => {
  it('day shows the last 30 days ending today', () => {
    const { buckets } = periodRange('day', now, null);

    expect(buckets).toHaveLength(30);
    expect(buckets[0].start.getDate()).toBe(10); // 10 Nov
    expect(buckets[0].start.getMonth()).toBe(10);
    expect(buckets[29].start.getDate()).toBe(9); // today
  });

  it('week shows the last 12 Monday-start weeks, ending with this week', () => {
    const { buckets } = periodRange('week', now, null);

    expect(buckets).toHaveLength(12);
    expect(buckets[11].start.getDate()).toBe(7); // Monday of this week
    expect(buckets[11].start.getDay()).toBe(1);
    expect(buckets[0].start.getDay()).toBe(1);
  });

  it('week containing a Sunday still starts on the previous Monday', () => {
    const sunday = new Date(2026, 11, 13, 9, 0);
    const { buckets } = periodRange('week', sunday, null);

    expect(buckets[11].start.getDate()).toBe(7);
  });

  it('year runs from the first expense year to this year', () => {
    const { buckets } = periodRange('year', now, new Date(2024, 4, 2));

    expect(buckets.map((b) => b.label)).toEqual(['2024', '2025', '2026']);
  });

  it('year shows only this year when there are no expenses', () => {
    const { buckets } = periodRange('year', now, null);

    expect(buckets.map((b) => b.label)).toEqual(['2026']);
  });
});

describe('comparisons', () => {
  it('compares today with the same time last week', () => {
    const { day } = comparisons(now);

    expect(day.current.start.getDate()).toBe(9);
    expect(day.previous.start.getDate()).toBe(2);
    expect(day.previous.end.getTime()).toBe(now.getTime() - 7 * 24 * 60 * 60 * 1000);
  });

  it('compares this week so far with the same week 4 weeks earlier', () => {
    const { week } = comparisons(now);

    expect(week.current.start.getDate()).toBe(7);
    expect(week.previous.start.getMonth()).toBe(10); // 9 Nov
    expect(week.previous.start.getDate()).toBe(9);
  });
});

describe('spanLabel', () => {
  it('shows one day as a single date', () => {
    expect(spanLabel(new Date(2026, 11, 9), new Date(2026, 11, 10))).toBe('9 Dec');
  });

  it('shows a range inside one month compactly', () => {
    expect(spanLabel(new Date(2026, 11, 7), new Date(2026, 11, 10))).toBe('7–9 Dec');
  });

  it('shows a range across months with both months', () => {
    expect(spanLabel(new Date(2026, 10, 30), new Date(2026, 11, 3))).toBe('30 Nov – 2 Dec');
  });
});

describe('bucketTotals', () => {
  const expense = (id: string, amountPaise: number, at: Date): Expense => ({
    id,
    amountPaise,
    description: '',
    createdAt: at.toISOString(),
    updatedAt: at.toISOString(),
  });

  it('sums each day and leaves empty days at zero', () => {
    const { buckets } = periodRange('day', now, null);
    const expenses = [
      expense('a', 1000, new Date(2026, 11, 7, 9)),
      expense('b', 250, new Date(2026, 11, 7, 20)),
      expense('c', 500, new Date(2026, 11, 9, 12)),
    ];

    const totals = bucketTotals(expenses, buckets);
    expect(totals[totals.length - 3]).toBe(1250); // 7 Dec
    expect(totals[totals.length - 1]).toBe(500); // 9 Dec (today)
    expect(totals.reduce((s, v) => s + v, 0)).toBe(1750);
  });

  it('sums by year', () => {
    const { buckets } = periodRange('year', now, new Date(2025, 0, 1));
    const expenses = [
      expense('a', 1000, new Date(2025, 6, 1)),
      expense('b', 400, new Date(2026, 1, 1)),
    ];

    expect(bucketTotals(expenses, buckets)).toEqual([1000, 400]);
  });

  it('ignores expenses outside the range', () => {
    const { buckets } = periodRange('day', now, null);

    expect(bucketTotals([expense('x', 999, new Date(2025, 0, 1))], buckets).every((v) => v === 0)).toBe(
      true,
    );
  });
});
