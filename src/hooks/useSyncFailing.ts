import { useSyncExternalStore } from 'react';

import { isSyncFailing, subscribeSyncStatus } from '../db/sync';

// True while the last backup attempt failed (offline, expired session, or rejected write).
export function useSyncFailing(): boolean {
  return useSyncExternalStore(subscribeSyncStatus, isSyncFailing);
}
