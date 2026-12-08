import { useSyncExternalStore } from 'react';

// A counter that goes up whenever the expense data may have changed: a local add, delete or undo,
// rows arriving from a restore, or the app coming back on a new day. Screens and hooks that read
// expenses depend on it, so any of them reloads without knowing who made the change.
let version = 0;
const listeners = new Set<() => void>();

export function bumpDataVersion() {
  version += 1;
  listeners.forEach((listener) => listener());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function useDataVersion(): number {
  return useSyncExternalStore(subscribe, () => version);
}
