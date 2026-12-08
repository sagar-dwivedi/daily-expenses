import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { BadgeMedal } from '../components/BadgeMedal';
import { Icon } from '../components/Icon';
import type { IconName } from '../components/iconPaths';
import { ProgressBar } from '../components/ProgressBar';
import { ScreenHeader } from '../components/ScreenHeader';
import {
  levelTitle,
  MAX_REWARDED_EXPENSES_PER_DAY,
  MAX_STREAK_BONUS_DAYS,
  XP_PER_EXPENSE,
  XP_PER_LOGGED_DAY,
  XP_PER_STREAK_DAY,
  type Badge,
} from '../game/engine';
import { useGame } from '../hooks/useGame';
import { colors, font, radius, space, tints } from '../theme';

const MEDAL = 64;

export default function Progress() {
  const insets = useSafeAreaInsets();
  const game = useGame();
  if (!game) return <View style={styles.screen} />;

  // Closest to unlocking first, so the next goal is always at the top.
  const upNext = game.badges
    .filter((b) => !b.earned)
    .sort((a, b) => b.progress / b.target - a.progress / a.target);
  const earned = game.badges.filter((b) => b.earned);
  const toNext = game.xpForLevel - game.xpIntoLevel;
  const atRisk = !game.loggedToday && game.streak > 0;

  return (
    // The status-bar inset sits on the outer view and the header stays put, so scrolled content
    // stops under the header instead of sliding up beneath the clock (the app is edge-to-edge).
    <View style={[styles.screen, { paddingTop: insets.top + space.md, paddingBottom: insets.bottom }]}>
      <ScreenHeader title="Progress" />
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={{ paddingBottom: space.xl, gap: space.md }}
        showsVerticalScrollIndicator={false}
      >
        <View
          style={styles.hero}
          accessible
          accessibilityLabel={`Level ${game.level}, ${levelTitle(game.level)}. ${game.xpIntoLevel} of ${game.xpForLevel} XP, ${toNext} to level ${game.level + 1}`}
        >
          <View style={styles.heroTop}>
            <View style={styles.level}>
              <Text style={styles.levelNumber}>{game.level}</Text>
            </View>
            <View style={styles.heroText}>
              <Text style={styles.heroTitle}>{levelTitle(game.level)}</Text>
              <Text style={styles.muted}>{game.xp} XP total</Text>
            </View>
          </View>
          <ProgressBar value={Math.min(1, game.xpIntoLevel / game.xpForLevel)} height={10} />
          <Text style={styles.muted}>
            {toNext} XP to level {game.level + 1} · {levelTitle(game.level + 1)}
          </Text>
        </View>

        <View style={styles.stats}>
          <Stat
            label="Streak"
            icon="fire"
            color={colors.streak}
            value={game.streak}
            unit={game.streak === 1 ? 'day' : 'days'}
            dim={game.streak === 0 || atRisk}
          />
          <Stat
            label="Best"
            icon="lightning-bolt"
            color={tints.yellow}
            value={game.bestStreak}
            unit={game.bestStreak === 1 ? 'day' : 'days'}
          />
          <Stat
            label="Badges"
            icon="star-circle"
            color={tints.pink}
            value={earned.length}
            unit={`of ${game.badges.length}`}
          />
        </View>
        {atRisk ? <Text style={styles.atRisk}>Log an expense today to keep your streak.</Text> : null}

        {upNext.length > 0 && <Text style={styles.section}>Up next</Text>}
        {upNext.map((b) => (
          <BadgeRow key={b.id} badge={b} />
        ))}

        {earned.length > 0 && <Text style={styles.section}>Earned</Text>}
        {earned.map((b) => (
          <BadgeRow key={b.id} badge={b} />
        ))}

        <Text style={styles.section}>How XP works</Text>
        <View style={styles.rules}>
          <Rule
            xp={XP_PER_EXPENSE}
            text={`per expense, the first ${MAX_REWARDED_EXPENSES_PER_DAY} each day`}
          />
          <Rule xp={XP_PER_LOGGED_DAY} text="for each day you log anything" />
          <Rule
            xp={`${XP_PER_STREAK_DAY}×`}
            text={`your streak day number, up to day ${MAX_STREAK_BONUS_DAYS} (at most +${XP_PER_STREAK_DAY * MAX_STREAK_BONUS_DAYS} a day)`}
          />
        </View>
      </ScrollView>
    </View>
  );
}

// Every tile has the same three parts (label, icon + number, unit) so the three line up exactly.
function Stat({
  label,
  icon,
  color,
  value,
  unit,
  dim,
}: {
  label: string;
  icon: IconName;
  color: string;
  value: number;
  unit: string;
  dim?: boolean;
}) {
  return (
    <View style={styles.stat} accessible accessibilityLabel={`${label}: ${value} ${unit}`}>
      <Text style={styles.statLabel}>{label}</Text>
      <View style={styles.statValueRow}>
        <View style={dim && styles.dim}>
          <Icon name={icon} size={22} color={color} />
        </View>
        <Text style={styles.statValue}>{value}</Text>
      </View>
      <Text style={styles.statUnit} numberOfLines={1}>
        {unit}
      </Text>
    </View>
  );
}

function BadgeRow({ badge: b }: { badge: Badge }) {
  return (
    <View
      style={styles.badge}
      accessible
      accessibilityLabel={`${b.title}. ${b.hint}. ${b.earned ? 'Unlocked' : `Locked, ${b.progress} of ${b.target}`}`}
    >
      <BadgeMedal badge={b} />
      <View style={styles.badgeText}>
        <Text style={styles.badgeTitle}>{b.title}</Text>
        <Text style={styles.badgeHint}>
          {b.hint}
          {b.earned ? '' : ` · ${b.progress} / ${b.target}`}
        </Text>
        {!b.earned && <ProgressBar value={b.progress / b.target} height={6} />}
      </View>
    </View>
  );
}

function Rule({ xp, text }: { xp: number | string; text: string }) {
  return (
    <View style={styles.rule}>
      <Text style={styles.ruleXp}>+{xp}</Text>
      <Text style={styles.ruleText}>{text}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background, paddingHorizontal: space.xl },
  scroll: { flex: 1 },
  muted: { fontFamily: font.regular, fontSize: 14, color: colors.muted },
  hero: {
    backgroundColor: colors.card,
    borderColor: colors.border,
    borderWidth: 1,
    borderRadius: radius.card,
    padding: space.lg,
    gap: space.md,
  },
  heroTop: { flexDirection: 'row', alignItems: 'center', gap: space.lg },
  heroText: { flex: 1 },
  heroTitle: { fontFamily: font.bold, fontSize: 22, color: colors.text },
  level: {
    width: MEDAL,
    height: MEDAL,
    borderRadius: MEDAL / 2,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.accent,
  },
  levelNumber: { fontFamily: font.bold, fontSize: 28, color: colors.onAccent },
  stats: { flexDirection: 'row', gap: space.md },
  stat: {
    flex: 1,
    backgroundColor: colors.card,
    borderColor: colors.border,
    borderWidth: 1,
    borderRadius: radius.card,
    paddingVertical: space.md,
    paddingHorizontal: space.lg,
    gap: space.xs,
  },
  statLabel: { fontFamily: font.semibold, fontSize: 13, lineHeight: 18, color: colors.muted },
  statValueRow: { flexDirection: 'row', alignItems: 'center', gap: space.sm, height: 36 },
  statValue: {
    fontFamily: font.bold,
    fontSize: 28,
    lineHeight: 34,
    includeFontPadding: false,
    color: colors.text,
    fontVariant: ['tabular-nums'],
  },
  statUnit: { fontFamily: font.regular, fontSize: 13, lineHeight: 18, color: colors.muted },
  atRisk: { fontFamily: font.regular, fontSize: 14, color: colors.streak },
  dim: { opacity: 0.55 },
  section: {
    fontFamily: font.semibold,
    fontSize: 13,
    color: colors.muted,
    textTransform: 'uppercase',
    letterSpacing: 0.6,
    marginTop: space.sm,
  },
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.lg,
    backgroundColor: colors.card,
    borderColor: colors.border,
    borderWidth: 1,
    borderRadius: radius.card,
    padding: space.lg,
  },
  badgeText: { flex: 1, gap: space.xs },
  badgeTitle: { fontFamily: font.semibold, fontSize: 16, color: colors.text },
  badgeHint: { fontFamily: font.regular, fontSize: 14, color: colors.muted },
  rules: {
    backgroundColor: colors.card,
    borderColor: colors.border,
    borderWidth: 1,
    borderRadius: radius.card,
    padding: space.lg,
    gap: space.md,
  },
  rule: { flexDirection: 'row', alignItems: 'baseline', gap: space.md },
  ruleXp: { fontFamily: font.bold, fontSize: 16, color: colors.accent, width: 40 },
  ruleText: { flex: 1, fontFamily: font.regular, fontSize: 14, lineHeight: 20, color: colors.muted },
});
