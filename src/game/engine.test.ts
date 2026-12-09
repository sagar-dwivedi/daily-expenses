import { computeGame, levelFor } from './engine';

const NOW = new Date(2026, 11, 8, 15, 0); // 8 Dec 2026, local
const at = (daysAgo: number) => ({ createdAt: new Date(2026, 11, 8 - daysAgo, 12, 0).toISOString() });

describe('levelFor', () => {
  it('starts at level 1 and thresholds grow', () => {
    expect(levelFor(0)).toMatchObject({ level: 1, xpIntoLevel: 0, xpForLevel: 100 });
    expect(levelFor(100).level).toBe(2);
    expect(levelFor(299).level).toBe(2);
    expect(levelFor(300).level).toBe(3);
  });
});

describe('computeGame', () => {
  it('is empty with no expenses', () => {
    const g = computeGame([], NOW);
    expect(g).toMatchObject({ xp: 0, level: 1, streak: 0, loggedToday: false });
    expect(g.badges.some((b) => b.earned)).toBe(false);
  });

  it('counts a streak through today, or from yesterday while today is unlogged', () => {
    expect(computeGame([at(0), at(1), at(2)], NOW).streak).toBe(3);
    expect(computeGame([at(1), at(2)], NOW)).toMatchObject({ streak: 2, loggedToday: false });
  });

  it('keeps a streak going across a month and a year boundary', () => {
    const newYear = new Date(2027, 0, 2, 15, 0);
    const day = (y: number, m: number, d: number) => ({ createdAt: new Date(y, m, d, 12, 0).toISOString() });
    const g = computeGame([day(2026, 11, 30), day(2026, 11, 31), day(2027, 0, 1), day(2027, 0, 2)], newYear);

    expect(g).toMatchObject({ streak: 4, bestStreak: 4 });
  });

  it('breaks the streak after a missed day but remembers the best one', () => {
    const g = computeGame([at(0), at(3), at(4), at(5), at(6)], NOW);
    expect(g.streak).toBe(1);
    expect(g.bestStreak).toBe(4);
  });

  it('awards XP for expenses, logged days and the streak position of each day', () => {
    // yesterday: 1 expense, day 1 of a streak; today: 2 expenses, day 2
    const g = computeGame([at(1), at(0), at(0)], NOW);
    expect(g.xp).toBe(10 + 20 + 5 + (20 + 20 + 10));
  });

  it('caps rewarded expenses per day so tiny entries cannot be farmed', () => {
    const spam = Array.from({ length: 40 }, () => at(0));
    expect(computeGame(spam, NOW).xp).toBe(5 * 10 + 20 + 5);
    expect(computeGame(spam, NOW).badges.find((b) => b.id === 'logs10')?.earned).toBe(true); // still counted for badges
  });

  it('caps the streak bonus at a week', () => {
    const xpFor = (days: number) =>
      computeGame(
        Array.from({ length: days }, (_, i) => at(i)),
        NOW,
      ).xp;
    expect(xpFor(8) - xpFor(7)).toBe(10 + 20 + 7 * 5); // day 8 adds no extra bonus beyond day 7's
  });

  it('ignores unreadable and future-dated entries so a changed clock cannot fake a streak', () => {
    const entries = [{ createdAt: 'garbage' }, at(0), at(-1), at(-2), at(-3)];
    expect(computeGame(entries, NOW)).toMatchObject({ streak: 1, bestStreak: 1 });
    expect(computeGame(entries, NOW).badges.find((b) => b.id === 'first')?.progress).toBe(1);
  });

  it('unlocks badges and reports progress on locked ones', () => {
    const b = computeGame([at(0), at(1), at(2), at(3)], NOW).badges;
    expect(b.find((x) => x.id === 'first')?.earned).toBe(true);
    expect(b.find((x) => x.id === 'streak7')).toMatchObject({ earned: false, progress: 4, target: 7 });
    expect(b.find((x) => x.id === 'streak3')).toMatchObject({ earned: true, progress: 3 });
  });

  it('shows no level progress for a new account, and unlocks Level 5 at level 5', () => {
    const lvl = (xpDays: { createdAt: string }[]) =>
      computeGame(xpDays, NOW).badges.find((x) => x.id === 'level5');
    expect(lvl([])).toMatchObject({ earned: false, progress: 0 });
    const many = Array.from({ length: 30 }, (_, i) => at(i));
    expect(computeGame(many, NOW).level).toBeGreaterThanOrEqual(5);
    expect(lvl(many)?.earned).toBe(true);
  });
});
