import Storage from 'expo-sqlite/kv-store';
import { useSyncExternalStore } from 'react';

import type { Lesson } from './lessons/types';

/**
 * Lesson id → number of steps finished, counted from the first.
 * A step added to the middle of a released lesson shifts this count; add new steps at the end.
 */
export type Progress = Record<string, number>;

const KEY = 'progress';
const listeners = new Set<() => void>();
let progress = load();

function load(): Progress {
  try {
    const saved: unknown = JSON.parse(Storage.getItemSync(KEY) ?? '{}');
    if (typeof saved !== 'object' || saved === null) return {};
    return Object.fromEntries(
      Object.entries(saved).filter(([, steps]) => Number.isInteger(steps) && steps >= 0),
    );
  } catch (error) {
    console.warn('Could not read saved progress', error);
    return {};
  }
}

/** Steps count from 1. */
export function finishStep(lessonId: string, step: number) {
  // Going back over a finished lesson never lowers progress.
  if ((progress[lessonId] ?? 0) >= step) return;
  progress = { ...progress, [lessonId]: step };
  listeners.forEach((listener) => listener());
  try {
    Storage.setItemSync(KEY, JSON.stringify(progress));
  } catch (error) {
    console.warn('Could not save progress', error);
  }
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function getProgress(): Progress {
  return progress;
}

export function useProgress(): Progress {
  return useSyncExternalStore(subscribe, getProgress);
}

export function stepsDone(progress: Progress, lesson: Lesson): number {
  return Math.min(progress[lesson.id] ?? 0, lesson.steps.length);
}

export function isFinished(progress: Progress, lesson: Lesson): boolean {
  return stepsDone(progress, lesson) === lesson.steps.length;
}
