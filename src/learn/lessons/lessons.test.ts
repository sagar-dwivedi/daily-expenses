import { lessons } from '.';

const expectUnique = (values: string[]) => expect([...new Set(values)]).toEqual(values);

test('lesson ids are unique', () => {
  expectUnique(lessons.map((lesson) => lesson.id));
});

test.each(lessons.map((lesson) => [lesson.id, lesson] as const))(
  '%s is complete and consistent',
  (_, lesson) => {
    expect(lesson.steps.length).toBeGreaterThan(0);
    expect(lesson.sources.length).toBeGreaterThan(0);
    for (const { url } of lesson.sources) expect(url).toMatch(/^https:\/\//);
    // React uses these as keys, so a repeat would draw the wrong row.
    expectUnique(lesson.steps.map((step) => step.title));
    expectUnique(lesson.sources.map((source) => source.url));
    for (const step of lesson.steps) {
      for (const block of step.blocks) {
        if (block.kind === 'terms') expectUnique(block.items.map((item) => item.term));
        if (block.kind === 'quiz') expectUnique(block.options);
      }
      // The step screen tracks a single answer per step.
      const quizzes = step.blocks.filter((block) => block.kind === 'quiz');
      expect(quizzes.length).toBeLessThanOrEqual(1);
      for (const quiz of quizzes) expect(quiz.options[quiz.answer]).toBeDefined();
    }
  },
);
