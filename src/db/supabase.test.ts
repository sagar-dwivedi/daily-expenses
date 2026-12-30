jest.mock('expo-sqlite/localStorage/install', () => ({}));
jest.mock('react-native', () => ({ AppState: { addEventListener: jest.fn() } }));

// Set when a Supabase package is actually loaded, so a test can tell an import from first use.
let mockLoaded = false;
const mockGetSession = jest.fn();
const mockAuth = jest.fn(() => ({
  getSession: mockGetSession,
  startAutoRefresh: jest.fn(),
  stopAutoRefresh: jest.fn(),
}));
jest.mock('@supabase/auth-js', () => {
  mockLoaded = true;
  return { GoTrueClient: mockAuth };
});
const mockPostgrest = jest.fn((_url: string, _options: unknown) => ({ from: jest.fn() }));
jest.mock('@supabase/postgrest-js', () => ({ PostgrestClient: mockPostgrest }));

// The real polyfill (expo-sqlite/localStorage/install) is mocked above, so stand in for its global.
(globalThis as { localStorage?: unknown }).localStorage = {};

const ENV = { ...process.env };
const CONFIGURED = {
  EXPO_PUBLIC_SUPABASE_URL: 'https://abc.supabase.co',
  EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY: 'k',
};

function load(env: Record<string, string | undefined>) {
  jest.resetModules();
  mockAuth.mockClear();
  mockPostgrest.mockClear();
  mockLoaded = false;
  process.env = { ...ENV, ...env };
  return require('./supabase') as typeof import('./supabase');
}

afterAll(() => {
  process.env = ENV;
});

describe('getSupabase', () => {
  it('returns null and builds nothing when config is missing', () => {
    const m = load({ EXPO_PUBLIC_SUPABASE_URL: undefined, EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY: undefined });
    expect(m.cloudConfigured).toBe(false);
    expect(m.getSupabase()).toBeNull();
    expect(mockAuth).not.toHaveBeenCalled();
  });

  it('builds the client once, on first use, and reuses it', () => {
    const m = load(CONFIGURED);
    // Importing the file must not load the Supabase packages: that would put them back on the startup path.
    expect(mockLoaded).toBe(false);
    expect(m.getSupabase()).toBe(m.getSupabase());
    expect(mockLoaded).toBe(true);
    expect(mockAuth).toHaveBeenCalledTimes(1);
    expect(mockPostgrest).toHaveBeenCalledTimes(1);
  });

  it('keeps the storage key supabase-js used, so existing sign-ins survive the switch', () => {
    load(CONFIGURED).getSupabase();
    expect(mockAuth.mock.calls[0]).toEqual([
      expect.objectContaining({
        url: 'https://abc.supabase.co/auth/v1',
        storageKey: 'sb-abc-auth-token',
        headers: { Authorization: 'Bearer k', apikey: 'k' },
      }),
    ]);
    expect(mockPostgrest.mock.calls[0][0]).toBe('https://abc.supabase.co/rest/v1');
  });
});

describe('table requests', () => {
  async function send(token: string | null, headers?: Record<string, string>) {
    load(CONFIGURED).getSupabase();
    mockGetSession.mockResolvedValue({ data: { session: token ? { access_token: token } : null } });
    const { wrapFetch } = mockPostgrest.mock.calls[0][1] as { wrapFetch: (f: typeof fetch) => typeof fetch };
    const inner = jest.fn().mockResolvedValue({});
    await wrapFetch(inner as unknown as typeof fetch)('https://x', { headers });
    return new Headers(inner.mock.calls[0][1].headers);
  }

  it('sends the signed-in user token as the Bearer, and the key as apikey', async () => {
    const h = await send('user-jwt');
    expect(h.get('apikey')).toBe('k');
    expect(h.get('Authorization')).toBe('Bearer user-jwt');
  });

  it('sends no Bearer when signed out: the publishable key is not a token', async () => {
    const h = await send(null);
    expect(h.get('apikey')).toBe('k');
    expect(h.has('Authorization')).toBe(false);
  });

  it('leaves headers a caller set alone', async () => {
    const h = await send('user-jwt', { apikey: 'other', Authorization: 'Bearer custom' });
    expect(h.get('apikey')).toBe('other');
    expect(h.get('Authorization')).toBe('Bearer custom');
  });
});

describe('getStoredUser', () => {
  const stored = (value: string | null) => {
    (globalThis as { localStorage?: unknown }).localStorage = {
      getItem: (name: string) => (name === 'sb-abc-auth-token' ? value : null),
    };
    return load(CONFIGURED).getStoredUser();
  };

  it('still knows the account when its login has expired', () => {
    expect(stored(JSON.stringify({ expires_at: 1, user: { id: 'u1' } }))).toEqual({ id: 'u1' });
  });

  it('is null when signed out, or when the saved login is unreadable', () => {
    expect(stored(null)).toBeNull();
    expect(stored('{')).toBeNull();
  });
});
