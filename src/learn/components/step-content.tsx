import { StyleSheet, Text, View } from 'react-native';

import { CodeBlock } from '../components/code-block';
import { QuizBlock } from '../components/quiz-block';
import type { Block, Term } from '../lessons/types';
import { useTheme } from '../theme';
import { radius, space, type } from '../../theme';

type Props = { blocks: Block[]; picked: number | null; onPick: (option: number) => void };

/** Draws each kind of block. A new kind in types.ts needs a case here. */
export function StepContent({ blocks, picked, onPick }: Props) {
  const theme = useTheme();
  return blocks.map((block, index) => {
    switch (block.kind) {
      case 'text':
        return (
          <Text key={index} style={[styles.text, { color: theme.text }]}>
            {block.body}
          </Text>
        );
      case 'code':
        return <CodeBlock key={index} code={block.code} />;
      case 'terms':
        return <TermList key={index} terms={block.items} />;
      case 'quiz':
        return <QuizBlock key={index} quiz={block} picked={picked} onPick={onPick} />;
      default:
        // Fails the type check if a kind is missing above.
        return block satisfies never;
    }
  });
}

function TermList({ terms }: { terms: Term[] }) {
  const theme = useTheme();
  return (
    <View style={[styles.terms, { backgroundColor: theme.surface }]}>
      {terms.map(({ term, detail }, index) => (
        <View
          key={term}
          accessible
          style={[styles.item, index > 0 && styles.divided, { borderColor: theme.border }]}
        >
          <Text style={[styles.term, { color: theme.text }]}>{term}</Text>
          <Text style={[styles.detail, { color: theme.muted }]}>{detail}</Text>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  text: type.reading,
  // A grouped card, padded on the left only, so the lines between terms run to its edge.
  terms: { borderRadius: radius.card, paddingLeft: space.lg },
  item: { paddingVertical: space.md, paddingRight: space.lg, gap: 2 },
  divided: { borderTopWidth: StyleSheet.hairlineWidth },
  term: type.headline,
  detail: type.small,
});
