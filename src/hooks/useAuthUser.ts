import { useEffect, useState } from 'react';

import type { User } from '@supabase/auth-js';

import { getStoredUser, getSupabase } from '../db/supabase';

// `live` is false while the login is only what this device remembers: just opened, or expired with
// no network to refresh it. Show the account either way, but wait for `live` before syncing.
export type AuthUser = { id: string; email: string; live: boolean };

const toAuthUser = (u: User | null | undefined, live: boolean): AuthUser | null =>
  u && !u.is_anonymous ? { id: u.id, email: u.email ?? '', live } : null;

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
    // Show a remembered account at once: offline, the first event below waits on refresh retries.
    void Promise.resolve().then(() => setUser(toAuthUser(getStoredUser(), false) ?? undefined));
    // Fires with the stored session once it is usable, then on every sign-in, sign-out and refresh.
    const { data } = supabase.auth.onAuthStateChange((_event, session) => {
      setUser(session ? toAuthUser(session.user, true) : toAuthUser(getStoredUser(), false));
    });
    return () => data.subscription.unsubscribe();
  }, [enabled]);

  return user;
}
