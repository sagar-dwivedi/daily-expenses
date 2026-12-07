import { useEffect, useState } from 'react';
import { AppState } from 'react-native';

import { ensureAnonymousSession } from '../db/supabase';

// Signs the install in anonymously in the background and returns the user id
// once known. Returns null while offline or before the first sign-in succeeds,
// so the local app never waits on the network. Retries whenever the app comes
// back to the foreground.
export function useAnonymousUserId(): string | null {
  const [userId, setUserId] = useState<string | null>(null);

  useEffect(() => {
    let active = true;

    async function signIn() {
      try {
        const session = await ensureAnonymousSession();
        if (active && session) setUserId(session.user.id);
      } catch (e) {
        console.warn('Anonymous sign-in failed; staying local-only', e);
      }
    }

    signIn();
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'active') signIn();
    });

    return () => {
      active = false;
      subscription.remove();
    };
  }, []);

  return userId;
}
