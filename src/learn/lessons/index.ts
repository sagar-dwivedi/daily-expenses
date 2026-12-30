import { allocationAndSettlement } from './allocation-and-settlement';
import { capstone } from './capstone';
import { corporateActionsAndFx } from './corporate-actions-and-fx';
import { firmsAndFees } from './firms-and-fees';
import { instruments } from './instruments';
import { navAndReturns } from './nav-and-returns';
import { ordersAndFills } from './orders-and-fills';
import { pointInTimeData } from './point-in-time-data';
import { positionsAndPnl } from './positions-and-pnl';
import { reconciliation } from './reconciliation';
import { regulationAndRecords } from './regulation-and-records';
import { riskAndPerformance } from './risk-and-performance';
import { securityMaster } from './security-master';
import { sizingAndLimits } from './sizing-and-limits';
import { statementsAndValuation } from './statements-and-valuation';
import type { Lesson } from './types';

/** In learning order. */
export const sections: { title: string; data: Lesson[] }[] = [
  { title: 'Foundations', data: [firmsAndFees, instruments, securityMaster] },
  {
    title: 'From order to fund value',
    data: [
      ordersAndFills,
      allocationAndSettlement,
      positionsAndPnl,
      corporateActionsAndFx,
      navAndReturns,
      reconciliation,
    ],
  },
  {
    title: 'From idea to portfolio',
    data: [pointInTimeData, statementsAndValuation, sizingAndLimits, riskAndPerformance],
  },
  { title: 'Putting it together', data: [regulationAndRecords, capstone] },
];

export const lessons = sections.flatMap((section) => section.data);

export function findLesson(id: string): Lesson | undefined {
  return lessons.find((lesson) => lesson.id === id);
}
