import type { ReactElement, ReactNode } from 'react';

// The part of expo-observe this app uses.
type ObserveApi = {
  Observe: {
    configure(config: { integrations?: Record<string, boolean>; dispatchingEnabled?: boolean }): void;
    reportError(error: unknown): void;
    logEvent(name: string, options?: { attributes?: Record<string, string | number | boolean> }): void;
  };
  ObserveRoot: (props: { children?: ReactNode; errorBoundaryFallback?: ReactElement }) => ReactElement | null;
  useObserve(): { markInteractive(): void };
};

// Used when the native module is missing.
const noop: ObserveApi = {
  Observe: { configure() {}, reportError() {}, logEvent() {} },
  ObserveRoot: ({ children }) => <>{children}</>,
  useObserve: () => ({ markInteractive() {} }),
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
