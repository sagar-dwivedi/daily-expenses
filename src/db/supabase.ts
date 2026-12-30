import type { GoTrueClient, Session, User } from '@supabase/auth-js';
import type { PostgrestClient } from '@supabase/postgrest-js';
import { AppState } from 'react-native';

const url = process.env.EXPO_PUBLIC_SUPABASE_URL;
const key = process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

// Backup is optional: without config the app runs offline-only and counts as signed out.
export const cloudConfigured = Boolean(url && key);

// The two parts of Supabase this app uses: sign-in (auth) and reading and writing rows (from).
export type Supabase = { auth: GoTrueClient; from: PostgrestClient['from'] };

let client: Supabase | null = null;

// supabase-js's default name. Keeping it means people already signed in stay signed in.
const storageKey = (projectUrl: string) => `sb-${new URL(projectUrl).hostname.split('.')[0]}-auth-token`;

// The account saved on this device, even when its login has expired and can't be refreshed yet.
// Supabase reports that as no session while offline, but only deletes the saved one on sign-out or
// when the server rejects it.
export function getStoredUser(): User | null {
  if (!url || !getSupabase()) return null; // getSupabase also installs localStorage
  try {
    return (JSON.parse(localStorage.getItem(storageKey(url)) ?? 'null') as Session | null)?.user ?? null;
  } catch {
    return null; // unreadable: Supabase will report it as signed out too
  }
}

// Built from @supabase/auth-js and @supabase/postgrest-js directly, wired the way supabase-js wires
// them, instead of using supabase-js: that also bundles realtime, storage and functions, about 5% of
// the app's JavaScript, which nothing here uses. If a feature like realtime is ever needed, switch
// back to createClient from @supabase/supabase-js.
export function getSupabase(): Supabase | null {
  if (!url || !key) return null;
  if (!client) {
    // Required here, on first use, rather than imported at the top: Metro runs static imports at
    // launch, and this file is on the startup path (layout → backup → sync). Callers already wait
    // for first paint, so the Supabase code and its storage polyfill no longer hold up the splash screen.
    /* eslint-disable @typescript-eslint/no-require-imports */
    require('expo-sqlite/localStorage/install');
    const { GoTrueClient: Auth } = require('@supabase/auth-js') as typeof import('@supabase/auth-js');
    const { PostgrestClient: Postgrest } =
      require('@supabase/postgrest-js') as typeof import('@supabase/postgrest-js');
    /* eslint-enable @typescript-eslint/no-require-imports */

    const base = new URL(url);
    const auth = new Auth({
      url: new URL('auth/v1', `${base.href.replace(/\/$/, '')}/`).href,
      headers: { Authorization: `Bearer ${key}`, apikey: key },
      storageKey: storageKey(url),
      storage: localStorage,
      autoRefreshToken: true,
      persistSession: true,
      detectSessionInUrl: false,
      flowType: 'implicit',
    });
    // The signed-in user's token when there is one. The publishable key is not a token, so it is
    // sent only as `apikey`, never as the Bearer (the server would reject it).
    const sessionToken = async () => (await auth.getSession()).data.session?.access_token ?? null;
    const rest = new Postgrest(new URL('rest/v1', `${base.href.replace(/\/$/, '')}/`).href, {
      schema: 'public',
      wrapFetch: (fetchFn) => async (input, init) => {
        const headers = new Headers(init?.headers);
        if (!headers.has('apikey')) headers.set('apikey', key);
        const token = await sessionToken();
        if (token && !headers.has('Authorization')) headers.set('Authorization', `Bearer ${token}`);
        return fetchFn(input, { ...init, headers });
      },
    });

    // Token refresh runs on a timer, which Android freezes in the background: pause it there
    // and resume (refreshing at once if needed) when the app returns.
    AppState.addEventListener('change', (state) => {
      if (state === 'active') void auth.startAutoRefresh();
      else void auth.stopAutoRefresh();
    });
    client = { auth, from: rest.from.bind(rest) };
  }
  return client;
}
