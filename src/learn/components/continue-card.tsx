import { router } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { ProgressBar } from '../components/progress-bar';
import { stepLink } from '../links';
import type { Lesson } from '../lessons/types';
import { useTheme } from '../theme';
import { font, radius } from '../../theme';

/** Opens the next unfinished step directly. */
export function ContinueCard({ lesson, done }: { lesson: Lesson; done: number }) {
  const theme = useTheme();
  const total = lesson.steps.length;

  return (
    <View style={styles.clip}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${done === 0 ? 'Start' : 'Continue'} ${lesson.title}, step ${done + 1} of ${total}`}
        onPress={() => router.push(stepLink(lesson.id, done + 1))}
        style={({ pressed }) => [styles.card, { backgroundColor: theme.surface }, pressed && styles.pressed]}
      >
        <Text style={[styles.action, { color: theme.accent }]}>{done === 0 ? 'Start' : 'Continue'}</Text>
        <Text style={[styles.title, { color: theme.text }]}>{lesson.title}</Text>
        <Text style={[styles.step, { color: theme.muted }]}>
          Step {done + 1}: {lesson.steps[done].title}
        </Text>
        <ProgressBar done={done} total={total} />
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  clip: { marginHorizontal: 20, marginTop: 8, borderRadius: radius.card, overflow: 'hidden' },
  card: { padding: 20, gap: 4 },
  pressed: { opacity: 0.8 },
  action: { fontSize: 15, lineHeight: 20, fontFamily: font.semibold },
  title: { fontSize: 24, lineHeight: 30, fontFamily: font.semibold },
  step: { fontFamily: font.regular, fontSize: 16, lineHeight: 22, marginBottom: 14 },
});
