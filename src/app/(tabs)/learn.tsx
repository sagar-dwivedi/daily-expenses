import { router } from 'expo-router';
import { useRef } from 'react';
import { SectionList, StyleSheet, Text, View } from 'react-native';
import Animated from 'react-native-reanimated';

import { ContinueCard } from '../../learn/components/continue-card';
import { ListRow } from '../../learn/components/list-row';
import { lessons, sections } from '../../learn/lessons';
import type { Lesson } from '../../learn/lessons/types';
import { lessonLink } from '../../learn/links';
import { isFinished, stepsDone, useProgress } from '../../learn/progress';
import { useTheme } from '../../learn/theme';
import { ScrollToTop } from '../../components/ScrollToTop';
import { TabHeader } from '../../components/ScreenHeader';
import { TabPage } from '../../components/TabPage';
import { GUTTER, space, type } from '../../theme';

type Lessons = SectionList<Lesson, (typeof sections)[number]>;
const AnimatedSectionList = Animated.createAnimatedComponent(SectionList<Lesson, (typeof sections)[number]>);

export default function LessonList() {
  const theme = useTheme();
  const progress = useProgress();
  const scroller = useRef<Lessons>(null);
  // A section list has no scroll-to-top of its own, so go through its scroller.
  const toTop = useRef({
    scrollToTop: () => scroller.current?.getScrollResponder()?.scrollTo({ y: 0, animated: true }),
  });
  const next = lessons.find((lesson) => !isFinished(progress, lesson));

  return (
    <TabPage title="Learn">
      {({ onScroll, room }) => (
        <>
          <ScrollToTop target={toTop} />
          <AnimatedSectionList
            showsVerticalScrollIndicator={false}
            onScroll={onScroll}
            ref={scroller}
            sections={sections}
            keyExtractor={(lesson: Lesson) => lesson.id}
            extraData={progress}
            stickySectionHeadersEnabled={false}
            contentContainerStyle={room}
            ListHeaderComponent={
              <>
                <View style={styles.header}>
                  <TabHeader title="Learn" />
                </View>
                {next ? <ContinueCard lesson={next} done={stepsDone(progress, next)} /> : null}
              </>
            }
            renderSectionHeader={({ section }) => {
              const finished = section.data.filter((lesson: Lesson) => isFinished(progress, lesson)).length;
              return (
                <View
                  accessible
                  accessibilityRole="header"
                  accessibilityLabel={`${section.title}, ${finished} of ${section.data.length} lessons done`}
                  style={styles.section}
                >
                  <Text style={[styles.sectionTitle, { color: theme.muted }]}>{section.title}</Text>
                  <Text style={[styles.sectionCount, { color: theme.muted }]}>
                    {finished}/{section.data.length}
                  </Text>
                </View>
              );
            }}
            renderItem={({ item: lesson, index, section }) => {
              const number = lessons.indexOf(lesson) + 1;
              const total = lesson.steps.length;
              const done = stepsDone(progress, lesson);
              const status = done === total ? 'done' : `${done} of ${total} steps`;
              return (
                <ListRow
                  first={index === 0}
                  last={index === section.data.length - 1}
                  leading={String(number)}
                  title={lesson.title}
                  detail={done === total ? undefined : lesson.outcome}
                  trailing={done === total ? '✓' : done > 0 ? `${done}/${total}` : undefined}
                  accessibilityLabel={`${number}. ${lesson.title}, ${status}`}
                  onPress={() => router.push(lessonLink(lesson.id))}
                />
              );
            }}
          />
        </>
      )}
    </TabPage>
  );
}

const styles = StyleSheet.create({
  header: { paddingHorizontal: GUTTER },
  section: {
    flexDirection: 'row',
    alignItems: 'baseline',
    paddingHorizontal: GUTTER + space.lg,
    paddingTop: space.xl,
    paddingBottom: space.sm,
  },
  sectionTitle: { ...type.label, flex: 1 },
  sectionCount: { ...type.label, fontVariant: ['tabular-nums'] },
});
