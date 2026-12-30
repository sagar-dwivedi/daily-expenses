import { router, useLocalSearchParams, useNavigation } from 'expo-router';
import { useRef, useState } from 'react';
import { StyleSheet, Text, View, type ScrollViewInstance } from 'react-native';

import { FooterButton } from '../../../learn/components/footer-button';
import { LessonPage } from '../../../learn/components/lesson-page';
import { StepContent } from '../../../learn/components/step-content';
import { findLesson } from '../../../learn/lessons';
import { stepLink } from '../../../learn/links';
import { finishStep } from '../../../learn/progress';
import { useTheme } from '../../../learn/theme';
import { GUTTER, space, type } from '../../../theme';

/** One step of a lesson. Each is its own screen, so the system back gesture returns to the previous one. */
export default function LessonStep() {
  const theme = useTheme();
  const params = useLocalSearchParams<{ id: string; step: string }>();
  const navigation = useNavigation();
  const scroll = useRef<ScrollViewInstance>(null);
  const [picked, setPicked] = useState<number | null>(null);

  const lesson = findLesson(params.id);
  const number = Number(params.step);
  const step = lesson?.steps[number - 1];
  if (!lesson || !step) {
    return <Text style={[styles.missing, { color: theme.text }]}>This step doesn’t exist.</Text>;
  }

  const total = lesson.steps.length;
  const isLast = number === total;
  const blocked = picked === null && step.blocks.some((block) => block.kind === 'quiz');

  function next() {
    // A second tap during the transition must not open the next step twice.
    if (!lesson || !navigation.isFocused()) return;
    finishStep(lesson.id, number);
    if (isLast) router.dismissTo('/learn');
    else router.push(stepLink(lesson.id, number + 1));
  }

  return (
    <LessonPage
      title={`${number} of ${total}`}
      progress={{ done: number, total }}
      scroller={scroll}
      // Answering adds the explanation, which can land below the fold.
      onContentSizeChange={() => {
        if (picked !== null) scroll.current?.scrollToEnd();
      }}
      footer={
        <FooterButton
          label={blocked ? 'Answer to continue' : isLast ? 'Finish lesson' : 'Next'}
          quiet={blocked}
          // The question can be below the fold, so take the reader to it.
          onPress={blocked ? () => scroll.current?.scrollToEnd() : next}
        />
      }
    >
      <View style={styles.content}>
        <Text accessibilityRole="header" style={[styles.title, { color: theme.text }]}>
          {step.title}
        </Text>
        <StepContent blocks={step.blocks} picked={picked} onPick={setPicked} />
      </View>
    </LessonPage>
  );
}

const styles = StyleSheet.create({
  content: { paddingHorizontal: GUTTER, gap: space.xl },
  title: type.title,
  missing: { ...type.reading, padding: 20 },
});
