import Storage from 'expo-sqlite/kv-store';
import { useCallback, useEffect, useState } from 'react';

import { Observe } from '../observe';

const KEY = 'swipeHintDone';

// Whether to explain the swipe actions: until one has been used once on this device. Starts hidden
// while the stored answer is read, so it never flashes for someone who has already learned it.
export function useSwipeHint() {
  const [show, setShow] = useState(false);

  useEffect(() => {
    let active = true;
    Storage.getItemAsync(KEY)
      .then((done) => active && setShow(done === null))
      .catch((e) => Observe.reportError(e)); // no hint is fine
    return () => {
      active = false;
    };
  }, []);

  const dismiss = useCallback(() => {
    setShow(false);
    Storage.setItemAsync(KEY, '1').catch((e) => Observe.reportError(e));
  }, []);

  return { show, dismiss };
}
