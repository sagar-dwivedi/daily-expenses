import { router, useLocalSearchParams } from 'expo-router';
import { Linking, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ScreenHeader } from '../../../components/ScreenHeader';

import { FooterButton } from '../../../learn/components/footer-button';
import { ListRow } from '../../../learn/components/list-row';
import { ProgressBar } from '../../../learn/components/progress-bar';
import { findLesson } from '../../../learn/lessons';
import { stepLink } from '../../../learn/links';
import { stepsDone, useProgress } from '../../../learn/progress';
import { useTheme } from '../../../learn/theme';
import { font, space } from '../../../theme';

export default function LessonOverview() {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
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
    <View style={styles.screen}>
      <View style={{ paddingTop: insets.top + space.md, paddingHorizontal: space.xl }}>
        <ScreenHeader title={lesson.title} />
      </View>
      <ScrollView contentContainerStyle={styles.content}>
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
        <Text accessibilityRole="header" style={[styles.heading, { color: theme.text }]}>
          Sources
        </Text>
        {lesson.sources.map((source, index) => (
          <ListRow
            key={source.url}
            first={index === 0}
            last={index === lesson.sources.length - 1}
            role="link"
            title={source.title}
            trailing="↗"
            accessibilityLabel={source.title}
            onPress={() => {
              Linking.openURL(source.url).catch((error) => console.warn('Could not open source', error));
            }}
          />
        ))}
      </ScrollView>
      <FooterButton
        label={done === 0 ? 'Start' : done === total ? 'Go through again' : 'Continue'}
        onPress={() => openStep(done === total ? 1 : done + 1)}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  content: { paddingBottom: 24 },
  text: { fontFamily: font.regular, fontSize: 17, lineHeight: 25 },
  intro: { gap: 16, paddingHorizontal: 20, paddingTop: 8, paddingBottom: 16 },
  heading: {
    fontSize: 20,
    lineHeight: 26,
    fontFamily: font.semibold,
    paddingHorizontal: 20,
    paddingTop: 28,
    paddingBottom: 6,
  },
});
