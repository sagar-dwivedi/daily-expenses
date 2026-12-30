import { Pressable, StyleSheet, Text, View } from 'react-native';

import type { Quiz } from '../lessons/types';
import { useTheme } from '../theme';
import { font } from '../../theme';

type Props = { quiz: Quiz; picked: number | null; onPick: (index: number) => void };

export function QuizBlock({ quiz, picked, onPick }: Props) {
  const theme = useTheme();
  const answered = picked !== null;
  const wasRight = picked === quiz.answer;

  return (
    <View style={[styles.quiz, { borderColor: theme.border }]}>
      <Text style={[styles.prompt, { color: theme.text }]}>{quiz.prompt}</Text>
      <View style={styles.options}>
        {quiz.options.map((option, index) => {
          const right = answered && index === quiz.answer;
          const wrong = answered && index === picked && !right;
          const color = right ? theme.correct : wrong ? theme.wrong : theme.muted;
          const backgroundColor = right ? theme.correctTint : wrong ? theme.wrongTint : theme.surface;
          const result = right ? ', correct answer' : wrong ? ', your answer, incorrect' : '';
          return (
            <View key={option} style={styles.clip}>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={option + result}
                accessibilityState={{ disabled: answered, selected: index === picked }}
                disabled={answered}
                onPress={() => onPick(index)}
                style={({ pressed }) => [
                  styles.option,
                  {
                    backgroundColor,
                    borderColor: pressed ? theme.accent : right || wrong ? color : theme.border,
                  },
                ]}
              >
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
            </View>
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
  quiz: { gap: 16, marginTop: 8, paddingTop: 24, borderTopWidth: StyleSheet.hairlineWidth },
  prompt: { fontSize: 19, lineHeight: 26, fontFamily: font.semibold },
  options: { gap: 10 },
  // Clips the Android ripple to the rounded corners.
  clip: { borderRadius: 12, overflow: 'hidden' },
  option: {
    minHeight: 54,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderWidth: 1,
    borderRadius: 12,
  },
  marker: {
    minWidth: 26,
    minHeight: 26,
    borderWidth: 1.5,
    borderRadius: 13,
    alignItems: 'center',
    justifyContent: 'center',
  },
  markerText: { fontSize: 13, lineHeight: 18, fontFamily: font.semibold },
  optionText: { flex: 1, fontFamily: font.regular, fontSize: 16, lineHeight: 22 },
  why: { padding: 16, gap: 4, borderRadius: 12 },
  verdict: { fontSize: 16, lineHeight: 22, fontFamily: font.semibold },
  whyText: { fontFamily: font.regular, fontSize: 16, lineHeight: 24 },
});
