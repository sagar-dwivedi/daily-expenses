import type { Expense } from '../types/expense';
import {
  bucketsSince,
  bucketTotals,
  comparisons,
  averagePerPeriod,
  isComparable,
  medianPaise,
  periodRange,
  spanLabel,
  topNotes,
} from './stats';

// Wednesday 9 December 2026 (month is 0-based).
const now = new Date(2026, 11, 9, 14, 0);

describe('periodRange', () => {
  it('day shows the last 30 days ending today', () => {
    const { buckets } = periodRange('day', now);

    expect(buckets).toHaveLength(30);
    expect(buckets[0].start.getDate()).toBe(10); // 10 Nov
    expect(buckets[0].start.getMonth()).toBe(10);
    expect(buckets[29].start.getDate()).toBe(9); // today
  });

  it('week shows the last 12 Monday-start weeks, ending with this week', () => {
    const { buckets } = periodRange('week', now);

    expect(buckets).toHaveLength(12);
    expect(buckets[11].start.getDate()).toBe(7); // Monday of this week
    expect(buckets[11].start.getDay()).toBe(1);
    expect(buckets[0].start.getDay()).toBe(1);
  });

  it('week containing a Sunday still starts on the previous Monday', () => {
    const sunday = new Date(2026, 11, 13, 9, 0);
    const { buckets } = periodRange('week', sunday);

    expect(buckets[11].start.getDate()).toBe(7);
  });

  it('year shows the last 12 months ending with this one', () => {
    const { buckets } = periodRange('year', now);

    expect(buckets).toHaveLength(12);
    expect(buckets[0].start).toEqual(new Date(2026, 0, 1)); // Jan 2026 .. Dec 2026
    expect(buckets[11].start.getMonth()).toBe(11);
    expect(buckets[11].end.getFullYear()).toBe(2027);
  });

  it('year rolls over the year boundary', () => {
    const { buckets } = periodRange('year', new Date(2026, 1, 10)); // Feb 2026

    expect(buckets[0].start.getFullYear()).toBe(2025);
    expect(buckets[0].start.getMonth()).toBe(2); // Mar 2025
  });
});

describe('comparisons', () => {
  it('compares today with the same time last week', () => {
    const { day } = comparisons(now);

    expect(day.current.start.getDate()).toBe(9);
    expect(day.previous.start.getDate()).toBe(2);
    expect(day.previous.end.getTime()).toBe(now.getTime() - 7 * 24 * 60 * 60 * 1000);
  });

  it('compares this week so far with the same point of last week', () => {
    const { week } = comparisons(now);

    expect(week.current.start.getDate()).toBe(7);
    expect(week.previous.start).toEqual(new Date(2026, 10, 30)); // Monday 30 Nov
    expect(week.previous.end.getTime()).toBe(now.getTime() - 7 * 24 * 60 * 60 * 1000);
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
    const { buckets } = periodRange('day', now);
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

  it('sums by month', () => {
    const { buckets } = periodRange('year', now); // Jan..Dec 2026
    const expenses = [
      expense('a', 1000, new Date(2026, 1, 3)),
      expense('b', 400, new Date(2026, 1, 20)),
      expense('c', 250, new Date(2026, 11, 1)),
    ];
    const totals = bucketTotals(expenses, buckets);

    expect(totals[1]).toBe(1400); // Feb
    expect(totals[11]).toBe(250); // Dec
  });

  it('ignores expenses outside the range', () => {
    const { buckets } = periodRange('day', now);

    expect(bucketTotals([expense('x', 999, new Date(2025, 0, 1))], buckets).every((v) => v === 0)).toBe(true);
  });
});

describe('bucketsSince', () => {
  it('drops days before the first expense, keeping the day it happened on', () => {
    const { buckets } = periodRange('day', now); // 10 Nov .. 9 Dec
    const counted = bucketsSince(buckets, new Date(2026, 11, 7, 15, 0)); // 7 Dec, 3pm

    expect(counted).toHaveLength(3); // 7, 8, 9 Dec
    expect(counted[0].start.getDate()).toBe(7);
  });

  it('keeps everything when the first expense is older than the window', () => {
    const { buckets } = periodRange('day', now);
    expect(bucketsSince(buckets, new Date(2025, 0, 1))).toHaveLength(30);
  });

  it('counts nothing before the first expense exists', () => {
    const { buckets } = periodRange('day', now);
    expect(bucketsSince(buckets, null)).toHaveLength(0);
  });
});

describe('topNotes', () => {
  const e = (id: string, amountPaise: number, description: string): Expense => ({
    id,
    amountPaise,
    description,
    createdAt: new Date(2026, 11, 9).toISOString(),
    updatedAt: new Date(2026, 11, 9).toISOString(),
  });

  it('groups by note ignoring case and spaces, biggest total first', () => {
    const list = topNotes([
      e('a', 2000, 'Chai'),
      e('b', 3000, 'Auto'),
      e('c', 1500, ' chai '),
      e('d', 200, 'AUTO'),
    ]);

    expect(list).toEqual([
      { note: 'Chai', count: 2, totalPaise: 3500 },
      { note: 'Auto', count: 2, totalPaise: 3200 },
    ]);
  });

  it('treats a plural and inner spacing as the same note, but leaves short words alone', () => {
    const list = topNotes([
      e('a', 100, 'Snack'),
      e('b', 200, 'snacks'),
      e('c', 50, 'Bus'),
      e('d', 60, 'cold  drink'),
    ]);

    expect(list[0]).toEqual({ note: 'Snack', count: 2, totalPaise: 300 });
    expect(list.map((n) => n.note)).toEqual(['Snack', 'cold  drink', 'Bus']);
  });

  it('groups a note written as one word or two', () => {
    const list = topNotes([e('a', 5000, 'Hair cut'), e('b', 15000, 'Haircut')]);

    expect(list).toEqual([{ note: 'Hair cut', count: 2, totalPaise: 20000 }]);
  });

  it('leaves out expenses without a note and respects the limit', () => {
    const list = topNotes([e('a', 100, ''), e('b', 200, '  '), e('c', 300, 'x'), e('d', 400, 'y')], 1);

    expect(list).toEqual([{ note: 'y', count: 1, totalPaise: 400 }]);
  });
});

describe('isComparable', () => {
  const previous = { start: new Date(2026, 11, 7) };

  it('needs logging to have started by the earlier span', () => {
    expect(isComparable(previous, new Date(2026, 11, 7, 18))).toBe(true); // later that same day
    expect(isComparable(previous, new Date(2026, 11, 8, 9))).toBe(false);
    expect(isComparable(previous, null)).toBe(false);
  });
});

it('names a week by its dates, not just its Monday', () => {
  const { buckets } = periodRange('week', new Date(2026, 11, 9));
  expect(buckets[buckets.length - 1].title).toBe('7–13 Dec');
});

describe('averagePerPeriod', () => {
  it('leaves out the unfinished period, and those before the first expense, but keeps empty ones', () => {
    expect(averagePerPeriod([0, 0, 300, 0, 600, 50], 4)).toEqual({ average: 300, over: 3 });
  });

  it('uses the unfinished period when it is the only one', () => {
    expect(averagePerPeriod([0, 0, 250], 1)).toEqual({ average: 250, over: 1 });
  });

  it('is zero before any expense', () => {
    expect(averagePerPeriod([0, 0, 0], 0)).toEqual({ average: 0, over: 0 });
  });
});

describe('medianPaise', () => {
  const m = (...amounts: number[]) =>
    medianPaise(
      amounts.map((amountPaise, i) => ({
        id: String(i),
        amountPaise,
        description: '',
        createdAt: '',
        updatedAt: '',
      })),
    );

  it('is 0 for no expenses, the middle for odd counts and the mean of the middle two for even', () => {
    expect(m()).toBe(0);
    expect(m(50000, 100, 200)).toBe(200); // a big outlier doesn't move it
    expect(m(100, 200, 300, 400)).toBe(250);
  });
});
