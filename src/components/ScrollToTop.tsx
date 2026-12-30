import { useScrollToTop } from 'expo-router';

type Props = { target: Parameters<typeof useScrollToTop>[0] };

// Scrolls `target` to the top when its tab is tapped again. A component and not a hook in the page: the
// hook re-renders its owner on every tab change, which held up the change itself.
export function ScrollToTop({ target }: Props) {
  useScrollToTop(target);
  return null;
}
