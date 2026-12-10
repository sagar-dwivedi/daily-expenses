// The game is derived entirely from the expense log: nothing extra is stored or synced, and
// deleting an expense naturally takes its points back.
type LogEntry = { createdAt: string };

// XP rules. Only the first few expenses a day earn points, so splitting a purchase or logging
// junk can't be farmed; consistency (the streak bonus) is what pays.
export const XP_PER_EXPENSE = 10;
export const MAX_REWARDED_EXPENSES_PER_DAY = 5;
export const XP_PER_LOGGED_DAY = 20;
export const XP_PER_STREAK_DAY = 5; // × the day's place in its streak …
export const MAX_STREAK_BONUS_DAYS = 7; // … counted up to this many days

// `levelsClimbed` is the level minus the starting one, so a new account reads 0, not 1.
type Metric = 'expenses' | 'days' | 'bestStreak' | 'levelsClimbed';
type BadgeDef = { id: string; title: string; hint: string; metric: Metric; target: number };

// `progress` is the current value, capped at the target.
export type Badge = Omit<BadgeDef, 'metric' | 'id'> & { id: BadgeId; earned: boolean; progress: number };

export type GameState = {
  xp: number;
  level: number;
  xpIntoLevel: number;
  xpForLevel: number;
  streak: number;
  bestStreak: number;
  loggedToday: boolean;
  badges: Badge[];
};

// Local calendar day, e.g. "2026-12-08". Not toISOString: that is UTC and would shift the day.
export function dayKey(d: Date): string {
  const p = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}

// The local calendar day as a whole number, so "the next day" is +1 with no Date or string work.
// Built from the local year, month and day (not the timestamp), so DST and time zones can't skew it.
const DAY_MS = 86_400_000;
const dayIndex = (d: Date) => Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / DAY_MS;

// Level n starts at 50·n·(n−1) XP: 0, 100, 300, 600, 1000 …
const levelStart = (level: number) => 50 * level * (level - 1);

export function levelFor(xp: number) {
  let level = 1;
  while (xp >= levelStart(level + 1)) level++;
  return {
    level,
    xpIntoLevel: xp - levelStart(level),
    xpForLevel: levelStart(level + 1) - levelStart(level),
  };
}

const LEVEL_TITLES = ['Rookie', 'Saver', 'Tracker', 'Planner', 'Strategist', 'Master', 'Legend'];
export const levelTitle = (level: number) => LEVEL_TITLES[Math.min(level, LEVEL_TITLES.length) - 1];

const BADGES = [
  {
    id: 'first',
    title: 'First step',
    hint: 'Log your first expense',
    metric: 'expenses',
    target: 1,
  },
  {
    id: 'logs10',
    title: 'Getting going',
    hint: 'Log 10 expenses',
    metric: 'expenses',
    target: 10,
  },
  {
    id: 'logs50',
    title: 'Bookkeeper',
    hint: 'Log 50 expenses',
    metric: 'expenses',
    target: 50,
  },
  {
    id: 'streak3',
    title: 'On fire',
    hint: 'Log 3 days in a row',
    metric: 'bestStreak',
    target: 3,
  },
  {
    id: 'streak7',
    title: 'Week warrior',
    hint: 'Log 7 days in a row',
    metric: 'bestStreak',
    target: 7,
  },
  {
    id: 'streak30',
    title: 'Unstoppable',
    hint: 'Log 30 days in a row',
    metric: 'bestStreak',
    target: 30,
  },
  {
    id: 'days30',
    title: 'Regular',
    hint: 'Log on 30 different days',
    metric: 'days',
    target: 30,
  },
  {
    id: 'level5',
    title: 'Level 5',
    hint: 'Climb 4 levels',
    metric: 'levelsClimbed',
    target: 4,
  },
] as const satisfies readonly BadgeDef[];

// Every badge id, so UI keyed by badge (see badgeStyle) must cover each one or fail to compile.
export type BadgeId = (typeof BADGES)[number]['id'];

export function computeGame(entries: LogEntry[], now: Date = new Date()): GameState {
  // expenses per local day. Entries with an unreadable timestamp, or dated in the future (the
  // phone clock was moved forward), are ignored: they must not earn streaks, XP or badges.
  const perDay = new Map<number, number>();
  let expenseCount = 0;
  for (const e of entries) {
    const date = new Date(e.createdAt);
    if (Number.isNaN(date.getTime()) || date > now) continue;
    const key = dayIndex(date);
    perDay.set(key, (perDay.get(key) ?? 0) + 1);
    expenseCount++;
  }
  const today = dayIndex(now);
  const keys = [...perDay.keys()].sort((a, b) => a - b);

  // One pass over the logged days: best streak, and XP (each day's streak position drives its bonus).
  let bestStreak = 0;
  let run = 0;
  let xp = 0;
  keys.forEach((key, i) => {
    run = i > 0 && keys[i - 1] + 1 === key ? run + 1 : 1;
    bestStreak = Math.max(bestStreak, run);
    xp +=
      Math.min(perDay.get(key)!, MAX_REWARDED_EXPENSES_PER_DAY) * XP_PER_EXPENSE +
      XP_PER_LOGGED_DAY +
      Math.min(run, MAX_STREAK_BONUS_DAYS) * XP_PER_STREAK_DAY;
  });

  // The streak stays alive through today: it only breaks once a whole day passes unlogged.
  const loggedToday = perDay.has(today);
  let streak = 0;
  for (let key = loggedToday ? today : today - 1; perDay.has(key); key--) streak++;

  const lvl = levelFor(xp);
  const metrics: Record<Metric, number> = {
    expenses: expenseCount,
    days: keys.length,
    bestStreak,
    levelsClimbed: lvl.level - 1,
  };
  const badges = BADGES.map(({ metric, ...b }) => ({
    ...b,
    earned: metrics[metric] >= b.target,
    progress: Math.min(metrics[metric], b.target),
  }));

  return { xp, ...lvl, streak, bestStreak, loggedToday, badges };
}
