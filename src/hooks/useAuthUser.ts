import { useEffect, useState } from 'react';

import { getSupabase } from '../db/supabase';

export type AuthUser = { id: string; email: string };

// The signed-in account: undefined until the stored session has been read, null when signed out.
// `enabled` holds this off until the screen has drawn, so loading the Supabase client doesn't
// compete with first paint. A leftover anonymous session from older builds counts as signed out.
export function useAuthUser(enabled = true): AuthUser | null | undefined {
  const [user, setUser] = useState<AuthUser | null | undefined>(undefined);

  useEffect(() => {
    if (!enabled) return;
    const supabase = getSupabase();
    if (!supabase) {
      // No cloud config in this build: offline-only, which is the same as signed out.
      void Promise.resolve().then(() => setUser(null));
      return;
    }
    // Fires once straight away with the stored session, then on every sign-in, sign-out and refresh.
    const { data } = supabase.auth.onAuthStateChange((_event, session) => {
      const u = session?.user;
      setUser(u && !u.is_anonymous ? { id: u.id, email: u.email ?? '' } : null);
    });
    return () => data.subscription.unsubscribe();
  }, [enabled]);

  return user;
}
