import type { ComponentProps, ComponentType } from 'react';
import type * as Real from 'expo-observe';

// The part of expo-observe this app uses, typed from the package itself so a changed signature
// fails the typecheck. Type-only imports are erased, so this is safe in Expo Go.
type ObserveApi = {
  Observe: Pick<typeof Real.Observe, 'configure' | 'reportError' | 'logEvent'>;
  ObserveRoot: ComponentType<ComponentProps<typeof Real.ObserveRoot>>;
  useObserve(): Pick<ReturnType<typeof Real.useObserve>, 'markInteractive'>;
};

// Used when the native module is missing. useObserve must return the same function every time:
// Spending's load effect depends on it, and a new one per render reloads the page in a loop.
const idle = { markInteractive() {} };
const noop: ObserveApi = {
  Observe: { configure() {}, reportError() {}, logEvent() {} },
  ObserveRoot: ({ children }) => <>{children}</>,
  useObserve: () => idle,
};

// expo-observe needs native code that Expo Go doesn't include, and importing it there
// throws. Fall back to no-ops so the app still runs in Expo Go; development and
// production builds get the real module.
function load(): ObserveApi {
  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    return require('expo-observe') as ObserveApi;
  } catch {
    return noop;
  }
}

export const { Observe, ObserveRoot, useObserve } = load();
