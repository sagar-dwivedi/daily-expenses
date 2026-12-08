import { useSQLiteContext } from 'expo-sqlite';
import { useEffect, useState } from 'react';

import { useDataVersion } from '../db/dataVersion';
import { listAllEntries } from '../db/expenses';
import { computeGame, type GameState } from '../game/engine';
import { Observe } from '../observe';

// Recomputes whenever the expense data changes. `enabled` lets the main screen hold the scan off
// until its own first load is done, so the two queries don't compete at launch.
export function useGame(enabled = true): GameState | null {
  const db = useSQLiteContext();
  const version = useDataVersion();
  const [game, setGame] = useState<GameState | null>(null);
  useEffect(() => {
    if (!enabled) return;
    let active = true;
    listAllEntries(db)
      .then((entries) => active && setGame(computeGame(entries)))
      .catch((e) => Observe.reportError(e)); // the bar simply stays empty; the expense list is unaffected
    return () => {
      active = false;
    };
  }, [db, version, enabled]);
  return game;
}
