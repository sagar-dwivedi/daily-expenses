import { BlurView } from 'expo-blur';
import type { RefObject } from 'react';
import { StyleSheet, type ViewInstance } from 'react-native';

import { radius, themed, useIsDark } from '../theme';

// The frosted backing of anything that floats: fills its parent and blurs `blurTarget`, the view behind.
export function Glass({ blurTarget }: { blurTarget: RefObject<ViewInstance | null> }) {
  const styles = useStyles();
  const isDark = useIsDark();
  return (
    <BlurView
      blurTarget={blurTarget}
      // Android 11 and older can't blur cheaply: they get the tinted, see-through look without it.
      blurMethod="dimezisBlurViewSdk31Plus"
      intensity={50}
      tint={isDark ? 'dark' : 'light'}
      style={styles.glass}
    />
  );
}

const useStyles = themed((colors) =>
  StyleSheet.create({
    // The tint keeps what's on it readable over anything; the light edge is what makes it read as glass.
    glass: {
      ...StyleSheet.absoluteFill,
      overflow: 'hidden',
      borderRadius: radius.pill,
      borderWidth: 1,
      borderColor: colors.glassEdge,
      backgroundColor: colors.glass,
    },
  }),
);
