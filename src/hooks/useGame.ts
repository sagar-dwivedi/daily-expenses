import { useSQLiteContext } from 'expo-sqlite';
import { useEffect, useState } from 'react';

import { listAllEntries } from '../db/expenses';
import { computeGame, type GameState } from '../game/engine';

// Recomputes when `refreshKey` changes. The main screen passes a key that changes on add, delete and
// midnight, and holds the scan (`enabled` false) until its own first load is done, so the two
// queries don't compete at launch. The badges screen omits both and loads once.
export function useGame(refreshKey?: unknown, enabled = true): GameState | null {
  const db = useSQLiteContext();
  const [game, setGame] = useState<GameState | null>(null);
  useEffect(() => {
    if (!enabled) return;
    let active = true;
    listAllEntries(db)
      .then((entries) => active && setGame(computeGame(entries)))
      .catch(() => {}); // the bar simply stays empty; the expense list itself is unaffected
    return () => {
      active = false;
    };
  }, [db, refreshKey, enabled]);
  return game;
}
