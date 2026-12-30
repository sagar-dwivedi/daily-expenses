import { router, useLocalSearchParams } from 'expo-router';
import { Linking, StyleSheet, Text, View } from 'react-native';

import { FooterButton } from '../../../learn/components/footer-button';
import { LessonPage } from '../../../learn/components/lesson-page';
import { ListRow } from '../../../learn/components/list-row';
import { ProgressBar } from '../../../learn/components/progress-bar';
import { findLesson } from '../../../learn/lessons';
import { stepLink } from '../../../learn/links';
import { stepsDone, useProgress } from '../../../learn/progress';
import { useTheme } from '../../../learn/theme';
import { GUTTER, space, type } from '../../../theme';

export default function LessonOverview() {
  const theme = useTheme();
  const { id } = useLocalSearchParams<{ id: string }>();
  const progress = useProgress();
  const lesson = findLesson(id);

  if (!lesson) {
    return <Text style={[styles.text, styles.intro, { color: theme.text }]}>This lesson doesn’t exist.</Text>;
  }

  const total = lesson.steps.length;
  const done = stepsDone(progress, lesson);
  const openStep = (step: number) => router.push(stepLink(lesson.id, step));

  return (
    <LessonPage
      title={lesson.title}
      largeTitle
      footer={
        <FooterButton
          label={done === 0 ? 'Start' : done === total ? 'Go through again' : 'Continue'}
          onPress={() => openStep(done === total ? 1 : done + 1)}
        />
      }
    >
      <View style={styles.intro}>
        <Text style={[styles.text, { color: theme.text }]}>{lesson.outcome}</Text>
        <ProgressBar done={done} total={total} />
      </View>
      {lesson.steps.map((step, index) => (
        <ListRow
          key={step.title}
          first={index === 0}
          last={index === total - 1}
          leading={index < done ? '✓' : String(index + 1)}
          title={step.title}
          // Finished steps and the next one are open; later ones build on them.
          disabled={index > done}
          highlighted={index === done}
          accessibilityLabel={`${index + 1}. ${step.title}${index < done ? ', done' : ''}`}
          onPress={() => openStep(index + 1)}
        />
      ))}
      <Text accessibilityRole="header" style={[styles.heading, { color: theme.muted }]}>
        Sources
      </Text>
      {lesson.sources.map((source, index) => (
        <ListRow
          key={source.url}
          first={index === 0}
          last={index === lesson.sources.length - 1}
          role="link"
          title={source.title}
          accessibilityLabel={source.title}
          onPress={() => {
            Linking.openURL(source.url).catch((error) => console.warn('Could not open source', error));
          }}
        />
      ))}
    </LessonPage>
  );
}

const styles = StyleSheet.create({
  text: type.reading,
  intro: { gap: space.lg, paddingHorizontal: GUTTER, paddingBottom: space.xl },
  heading: {
    ...type.label,
    paddingHorizontal: GUTTER + space.lg,
    paddingTop: space.xl,
    paddingBottom: space.sm,
  },
});
