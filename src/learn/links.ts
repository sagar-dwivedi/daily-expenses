import type { Href } from 'expo-router';

export function lessonLink(lessonId: string) {
  return { pathname: '/learn/[id]', params: { id: lessonId } } satisfies Href;
}

/** Steps count from 1 in links, as they do on screen. */
export function stepLink(lessonId: string, step: number) {
  return { pathname: '/learn/[id]/[step]', params: { id: lessonId, step: String(step) } } satisfies Href;
}
