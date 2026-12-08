jest.mock('react-native-url-polyfill/auto', () => ({}));
jest.mock('expo-sqlite/localStorage/install', () => ({}));
jest.mock('react-native', () => ({ AppState: { addEventListener: jest.fn() } }));

const mockCreate = jest.fn(() => ({ auth: { startAutoRefresh: jest.fn(), stopAutoRefresh: jest.fn() } }));
jest.mock('@supabase/supabase-js', () => ({ createClient: mockCreate }));

// The real polyfill (expo-sqlite/localStorage/install) is mocked above, so stand in for its global.
(globalThis as { localStorage?: unknown }).localStorage = {};

const ENV = { ...process.env };

function load(env: Record<string, string | undefined>) {
  jest.resetModules();
  mockCreate.mockClear();
  process.env = { ...ENV, ...env };
  // eslint-disable-next-line @typescript-eslint/no-require-imports -- fresh module per test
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
    expect(mockCreate).not.toHaveBeenCalled();
  });

  it('builds the client once, on first use, and reuses it', () => {
    const m = load({
      EXPO_PUBLIC_SUPABASE_URL: 'https://x.supabase.co',
      EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY: 'k',
    });
    expect(mockCreate).not.toHaveBeenCalled();
    expect(m.getSupabase()).toBe(m.getSupabase());
    expect(mockCreate).toHaveBeenCalledTimes(1);
  });
});
