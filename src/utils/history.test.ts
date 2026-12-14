import type { Expense } from '../types/expense';
import { monthItems } from './history';

const at = (id: string, date: Date, amountPaise: number): Expense => ({
  id,
  amountPaise,
  description: id,
  createdAt: date.toISOString(),
  updatedAt: date.toISOString(),
});

describe('monthItems', () => {
  const now = new Date(2026, 11, 9, 14, 0); // Wednesday 9 December 2026

  it('groups a month by local day with exact totals and relative labels', () => {
    const items = monthItems(
      new Date(2026, 11, 1),
      [
        at('c', new Date(2026, 11, 9, 18), 300), // newest first, as the database returns them
        at('b', new Date(2026, 11, 9, 9), 200),
        at('a', new Date(2026, 11, 8, 23, 30), 1000),
        at('z', new Date(2026, 11, 2, 8), 50),
      ],
      now,
    );

    expect(items.map((i) => i.kind)).toEqual(['month', 'day', 'day', 'day']);
    expect(items.map((i) => i.totalPaise)).toEqual([1550, 500, 1000, 50]); // month, today, yesterday, 2 Dec
    expect(items[0]).toMatchObject({ count: 4 });
    expect(items[1].label).toMatch(/^Today, /);
    expect(items[2].label).toMatch(/^Yesterday, /);
    expect(items.flatMap((i) => (i.kind === 'day' ? [i.expenses.length] : []))).toEqual([2, 1, 1]);
    expect(new Set(items.map((i) => i.key)).size).toBe(items.length); // keys are unique
  });
});
