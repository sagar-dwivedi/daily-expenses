import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { BadgeMedal } from '../components/BadgeMedal';
import { ProgressBar } from '../components/ProgressBar';
import { ScreenHeader } from '../components/ScreenHeader';
import {
  levelTitle,
  MAX_REWARDED_EXPENSES_PER_DAY,
  MAX_STREAK_BONUS_DAYS,
  XP_PER_EXPENSE,
  XP_PER_LOGGED_DAY,
} from '../game/engine';
import { useGame } from '../hooks/useGame';
import { colors, font, radius, space } from '../theme';

export default function Badges() {
  const insets = useSafeAreaInsets();
  const game = useGame();
  if (!game) return <View style={styles.screen} />;
  const earned = game.badges.filter((b) => b.earned).length;

  return (
    <ScrollView
      style={styles.screen}
      contentContainerStyle={{
        paddingTop: insets.top + space.md,
        paddingBottom: insets.bottom + space.xl,
        paddingHorizontal: space.xl,
        gap: space.md,
      }}
      showsVerticalScrollIndicator={false}
    >
      <ScreenHeader title="Badges" />

      <View style={styles.summary}>
        <Text style={styles.summaryLevel}>
          Level {game.level} · {levelTitle(game.level)}
        </Text>
        <Text style={styles.summaryText}>
          {game.xp} XP total · best streak {game.bestStreak} {game.bestStreak === 1 ? 'day' : 'days'} ·{' '}
          {earned} of {game.badges.length} badges
        </Text>
      </View>

      {game.badges.map((b) => (
        <View
          key={b.id}
          style={[styles.badge, !b.earned && styles.locked]}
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
      ))}

      <Text style={styles.how}>
        Earn XP: {XP_PER_EXPENSE} per expense (first {MAX_REWARDED_EXPENSES_PER_DAY} each day),{' '}
        {XP_PER_LOGGED_DAY}
        for each day you log, and a streak bonus that grows up to {MAX_STREAK_BONUS_DAYS} days.
      </Text>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  summary: {
    backgroundColor: colors.card,
    borderColor: colors.border,
    borderWidth: 1,
    borderRadius: radius.card,
    padding: space.lg,
    gap: space.xs,
  },
  summaryLevel: { fontFamily: font.bold, fontSize: 20, color: colors.accent },
  summaryText: { fontFamily: font.regular, fontSize: 14, color: colors.muted },
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.lg,
    backgroundColor: colors.card,
    borderColor: colors.accent,
    borderWidth: 1,
    borderRadius: radius.card,
    padding: space.lg,
  },
  // Not dimmed with opacity: that would drop the grey hint text below readable contrast.
  locked: { borderColor: colors.border },
  badgeText: { flex: 1 },
  badgeTitle: { fontFamily: font.semibold, fontSize: 16, color: colors.text },
  badgeHint: { fontFamily: font.regular, fontSize: 14, color: colors.muted },
  how: {
    fontFamily: font.regular,
    fontSize: 14,
    color: colors.muted,
    textAlign: 'center',
    marginTop: space.sm,
  },
});
