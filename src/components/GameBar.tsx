import { Pressable, StyleSheet, Text, View } from 'react-native';

import { levelTitle, type GameState } from '../game/engine';
import { colors, HIT, space, type } from '../theme';
import { Icon } from './Icon';
import { ProgressBar } from './ProgressBar';

// Level, XP progress and the logging streak. Tapping it opens the badges.
// While `game` loads it renders an empty bar of the same height, so the form below never jumps.
export function GameBar({ game, onPress }: { game: GameState | null; onPress: () => void }) {
  if (!game) return <View style={styles.bar} />;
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
      <Text style={styles.level} numberOfLines={1}>
        Lv {game.level} · {levelTitle(game.level)}
      </Text>
      <View style={styles.progress}>
        <ProgressBar value={progress} height={4} />
      </View>
      <View style={[styles.streak, (atRisk || game.streak === 0) && styles.streakIdle]}>
        <Icon name="fire" size={16} color={colors.streak} />
        <Text style={styles.streakNumber}>{game.streak}</Text>
      </View>
      {/* Says the bar opens something. */}
      <Text style={styles.chevron}>›</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  // One quiet line: the total above and the form below stay the loudest things on the screen.
  // It is also the tap target for the badges, so it keeps the full 48 dp height while loading.
  bar: { flexDirection: 'row', alignItems: 'center', gap: space.md, minHeight: HIT },
  pressed: { opacity: 0.6 },
  level: { ...type.caption, flexShrink: 1, color: colors.muted },
  progress: { flex: 1 },
  streak: { flexDirection: 'row', alignItems: 'center', gap: space.xs },
  // No streak yet, or it is alive but today isn't logged: dim the flame as a nudge.
  streakIdle: { opacity: 0.55 },
  chevron: { ...type.headline, color: colors.muted },
  streakNumber: { ...type.label, color: colors.text },
});
