import { Pressable, StyleSheet, Text, View } from 'react-native';

import { levelTitle, type GameState } from '../game/engine';
import { colors, font, radius, space } from '../theme';
import { Icon } from './Icon';
import { ProgressBar } from './ProgressBar';

const MEDAL = 40;
const BAR_HEIGHT = MEDAL + 2 * space.md + 2; // medal + padding + border

// Level, XP progress and the logging streak. Tapping it opens the badges.
// While `game` loads it renders an empty bar of the same height, so the form below never jumps.
export function GameBar({ game, onPress }: { game: GameState | null; onPress: () => void }) {
  if (!game) return <View style={[styles.bar, styles.placeholder]} />;
  const atRisk = !game.loggedToday && game.streak > 0;
  const progress = Math.min(1, game.xpIntoLevel / game.xpForLevel);
  const streakLabel =
    (game.streak === 1 ? '1 day streak' : `${game.streak} day streak`) +
    (atRisk ? ', log an expense today to keep it' : '');
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`Level ${game.level}, ${levelTitle(game.level)}. ${game.xpIntoLevel} of ${game.xpForLevel} XP. ${streakLabel}. Open badges`}
      style={({ pressed }) => [styles.bar, pressed && styles.pressed]}
    >
      <View style={styles.level}>
        <Text style={styles.levelNumber}>{game.level}</Text>
      </View>
      <View style={styles.middle}>
        <View style={styles.titleRow}>
          <Text style={styles.title} numberOfLines={1}>
            {levelTitle(game.level)}
          </Text>
          <Text style={styles.xp}>
            {game.xpIntoLevel} / {game.xpForLevel} XP
          </Text>
        </View>
        <ProgressBar value={progress} height={8} />
      </View>
      <View style={[styles.streak, (atRisk || game.streak === 0) && styles.streakIdle]}>
        <Icon name="fire" size={20} color={colors.streak} />
        <Text style={styles.streakNumber}>{game.streak}</Text>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  bar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.md,
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.card,
    padding: space.md,
    marginBottom: space.lg,
  },
  placeholder: { height: BAR_HEIGHT, opacity: 0.5 },
  pressed: { backgroundColor: colors.elevated },
  level: {
    width: MEDAL,
    height: MEDAL,
    borderRadius: MEDAL / 2,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.accent,
  },
  levelNumber: { fontFamily: font.bold, fontSize: 18, color: colors.onAccent },
  middle: { flex: 1, gap: space.sm },
  titleRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline' },
  title: { flexShrink: 1, fontFamily: font.semibold, fontSize: 16, color: colors.text },
  xp: { fontFamily: font.regular, fontSize: 14, color: colors.muted },
  streak: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    minWidth: 52,
    justifyContent: 'center',
    paddingVertical: space.sm,
    paddingHorizontal: space.md,
    borderRadius: radius.card,
    backgroundColor: colors.elevated,
  },
  // No streak yet, or it is alive but today isn't logged: dim the flame as a nudge.
  streakIdle: { opacity: 0.55 },
  streakNumber: { fontFamily: font.bold, fontSize: 16, color: colors.text },
});
