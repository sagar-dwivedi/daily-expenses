import Svg, { Path } from 'react-native-svg';

import { ICON_PATHS, type IconName } from './iconPaths';

// Decorative icon: callers label the control it sits in.
export function Icon({ name, size, color }: { name: IconName; size: number; color: string }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" accessibilityElementsHidden>
      <Path d={ICON_PATHS[name]} fill={color} />
    </Svg>
  );
}
