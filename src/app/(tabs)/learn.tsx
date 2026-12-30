import { router } from 'expo-router';
import { useRef } from 'react';
import { SectionList, StyleSheet, Text, View, type SectionListInstance } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useTabBarSpace } from '../../hooks/useTabBarSpace';
import { ContinueCard } from '../../learn/components/continue-card';
import { ListRow } from '../../learn/components/list-row';
import { lessons, sections } from '../../learn/lessons';
import type { Lesson } from '../../learn/lessons/types';
import { lessonLink } from '../../learn/links';
import { isFinished, stepsDone, useProgress } from '../../learn/progress';
import { useTheme } from '../../learn/theme';
import { ScrollToTop } from '../../components/ScrollToTop';
import { TabHeader } from '../../components/ScreenHeader';
import { space, type } from '../../theme';

export default function LessonList() {
  const theme = useTheme();
  const progress = useProgress();
  const insets = useSafeAreaInsets();
  const scroller = useRef<SectionListInstance>(null);
  // A section list has no scroll-to-top of its own, so go through its scroller.
  const toTop = useRef({
    scrollToTop: () => scroller.current?.getScrollResponder()?.scrollTo({ y: 0, animated: true }),
  });
  const { clearance } = useTabBarSpace();
  const next = lessons.find((lesson) => !isFinished(progress, lesson));

  return (
    <View style={[styles.screen, { paddingTop: insets.top + space.md }]}>
      <View style={styles.header}>
        <TabHeader title="Learn" />
        <ScrollToTop target={toTop} />
      </View>
      <SectionList
        ref={scroller}
        sections={sections}
        keyExtractor={(lesson: Lesson) => lesson.id}
        extraData={progress}
        stickySectionHeadersEnabled={false}
        contentContainerStyle={{ paddingBottom: clearance }}
        ListHeaderComponent={
          next ? <ContinueCard lesson={next} done={stepsDone(progress, next)} /> : undefined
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
              <Text style={[styles.sectionTitle, { color: theme.text }]}>{section.title}</Text>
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
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  header: { paddingHorizontal: space.xl },
  section: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: 12,
    paddingHorizontal: 20,
    paddingTop: 28,
    paddingBottom: 6,
  },
  sectionTitle: { ...type.title3, flex: 1 },
  sectionCount: { ...type.small, lineHeight: 25, fontVariant: ['tabular-nums'] },
});
