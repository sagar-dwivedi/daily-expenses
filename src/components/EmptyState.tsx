import type { ReactNode } from 'react';
import { Image, StyleSheet, Text, View } from 'react-native';

import { space, type, themed, useColors } from '../theme';

const receipt = require('../../assets/receipt.png');

// iOS's empty list: an icon, a title and a line on what to do, with an optional button below.
export function EmptyState({ title, body, children }: { title: string; body: string; children?: ReactNode }) {
  const styles = useStyles();
  const colors = useColors();
  return (
    <View style={styles.empty}>
      <Image source={receipt} style={styles.icon} tintColor={colors.muted} />
      <Text style={styles.title}>{title}</Text>
      <Text style={styles.body}>{body}</Text>
      {children}
    </View>
  );
}

const useStyles = themed((colors) =>
  StyleSheet.create({
    empty: { alignItems: 'center', paddingVertical: 48, paddingHorizontal: space.xxl },
    icon: { width: 52, height: 52, marginBottom: space.md },
    title: { ...type.title3, color: colors.text },
    body: { ...type.small, color: colors.muted, marginTop: space.xs, textAlign: 'center' },
  }),
);
