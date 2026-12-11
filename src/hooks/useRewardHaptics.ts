import { useEffect, useRef } from 'react';

import type { GameState } from '../game/engine';
import { haptics } from '../haptics';

// A short success buzz when a level is gained or a badge unlocks. The first value seen is the
// starting point, so opening the app never buzzes for progress that was already there.
export function useRewardHaptics(game: GameState | null) {
  const last = useRef<{ level: number; badges: number } | null>(null);
  useEffect(() => {
    if (!game) return;
    const now = { level: game.level, badges: game.badges.filter((b) => b.earned).length };
    const before = last.current;
    if (before && (now.level > before.level || now.badges > before.badges)) haptics.reward();
    last.current = now;
  }, [game]);
}
