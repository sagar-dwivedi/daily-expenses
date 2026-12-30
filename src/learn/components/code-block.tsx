import { ScrollView, StyleSheet, Text, useWindowDimensions } from 'react-native';

import { mono, useTheme } from '../theme';
import { radius } from '../../theme';

const SCREEN_MARGIN = 20;
const PADDING = 14;
/** Width of one character relative to the font size, in Menlo and Android's monospace. */
const CHARACTER_WIDTH = 0.602;

/** Shrinks slightly so the longest line fits, then scrolls sideways if it still doesn't. */
export function CodeBlock({ code }: { code: string }) {
  const theme = useTheme();
  const { width, fontScale } = useWindowDimensions();
  const longest = Math.max(...code.split('\n').map((line) => line.length));
  const available = width - 2 * (SCREEN_MARGIN + PADDING) - 2;
  const fitting = available / (longest * CHARACTER_WIDTH * fontScale);
  const fontSize = Math.min(15, Math.max(12, fitting));

  return (
    <ScrollView
      horizontal
      persistentScrollbar={fitting < fontSize}
      style={[styles.block, { backgroundColor: theme.surface, borderColor: theme.border }]}
      contentContainerStyle={styles.content}
    >
      <Text style={[styles.text, { color: theme.text, fontSize, lineHeight: fontSize * 1.55 }]}>{code}</Text>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  block: { flexGrow: 0, borderWidth: StyleSheet.hairlineWidth, borderRadius: radius.control },
  content: { padding: PADDING },
  text: { fontFamily: mono },
});
