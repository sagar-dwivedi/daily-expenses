import { Pressable, StyleSheet, Text, View } from 'react-native';

import type { Quiz } from '../lessons/types';
import { useTheme } from '../theme';
import { font, radius, space, type } from '../../theme';

type Props = { quiz: Quiz; picked: number | null; onPick: (index: number) => void };

export function QuizBlock({ quiz, picked, onPick }: Props) {
  const theme = useTheme();
  const answered = picked !== null;
  const wasRight = picked === quiz.answer;

  return (
    <View style={styles.quiz}>
      <Text style={[styles.prompt, { color: theme.text }]}>{quiz.prompt}</Text>
      <View style={[styles.options, { backgroundColor: theme.surface }]}>
        {quiz.options.map((option, index) => {
          const right = answered && index === quiz.answer;
          const wrong = answered && index === picked && !right;
          const color = right ? theme.correct : wrong ? theme.wrong : theme.muted;
          const backgroundColor = right ? theme.correctTint : wrong ? theme.wrongTint : theme.surface;
          const result = right ? ', correct answer' : wrong ? ', your answer, incorrect' : '';
          return (
            <Pressable
              key={option}
              accessibilityRole="button"
              accessibilityLabel={option + result}
              accessibilityState={{ disabled: answered, selected: index === picked }}
              disabled={answered}
              onPress={() => onPick(index)}
              style={({ pressed }) => [
                styles.option,
                { backgroundColor: pressed ? theme.track : backgroundColor },
              ]}
            >
              {index > 0 && <View style={[styles.divider, { backgroundColor: theme.border }]} />}
              <View
                style={[
                  styles.marker,
                  { borderColor: color, backgroundColor: right || wrong ? color : undefined },
                ]}
              >
                <Text style={[styles.markerText, { color: right || wrong ? theme.surface : color }]}>
                  {right ? '✓' : wrong ? '✕' : String.fromCharCode(65 + index)}
                </Text>
              </View>
              <Text
                style={[
                  styles.optionText,
                  { color: answered && !right && !wrong ? theme.muted : theme.text },
                ]}
              >
                {option}
              </Text>
            </Pressable>
          );
        })}
      </View>
      {answered && (
        <View
          accessibilityLiveRegion="polite"
          style={[styles.why, { backgroundColor: wasRight ? theme.correctTint : theme.wrongTint }]}
        >
          <Text style={[styles.verdict, { color: wasRight ? theme.correct : theme.wrong }]}>
            {wasRight ? 'Correct' : 'Not quite'}
          </Text>
          <Text style={[styles.whyText, { color: theme.text }]}>{quiz.why}</Text>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  quiz: { gap: space.lg, marginTop: space.md },
  prompt: type.title3,
  // One grouped card of answers.
  options: { borderRadius: radius.card, overflow: 'hidden' },
  option: {
    minHeight: 54,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: space.lg,
    paddingVertical: space.md,
  },
  // Starts at the text, as iOS does.
  divider: { position: 'absolute', top: 0, left: 54, right: 0, height: StyleSheet.hairlineWidth },
  marker: {
    minWidth: 26,
    minHeight: 26,
    borderWidth: 1.5,
    borderRadius: 13,
    alignItems: 'center',
    justifyContent: 'center',
  },
  markerText: { ...type.caption, fontFamily: font.semibold },
  optionText: { ...type.body, flex: 1 },
  why: { padding: 16, gap: 4, borderRadius: radius.card },
  verdict: type.headline,
  whyText: type.reading,
});
