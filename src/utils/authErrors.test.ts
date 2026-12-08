import { friendlyAuthError, isExistingAccount, validateCredentials } from './authErrors';

describe('friendlyAuthError', () => {
  it('translates documented codes', () => {
    expect(friendlyAuthError({ code: 'invalid_credentials', message: 'x' })).toBe('Wrong email or password.');
    expect(friendlyAuthError({ code: 'over_request_rate_limit', message: 'x' })).toMatch(/Too many/);
  });

  it('explains a dropped connection', () => {
    expect(friendlyAuthError({ name: 'AuthRetryableFetchError', message: 'Failed to fetch' })).toMatch(
      /Can't reach the server/,
    );
  });

  it("shows the server's own wording for a weak password, since the project sets the rules", () => {
    const message = 'Password should contain at least one uppercase letter.';
    expect(friendlyAuthError({ code: 'weak_password', message })).toBe(message);
  });

  it('explains disabled sign-ups and banned accounts', () => {
    expect(friendlyAuthError({ code: 'email_provider_disabled', message: 'x' })).toMatch(/turned off/);
    expect(friendlyAuthError({ code: 'user_banned', message: 'x' })).toMatch(/blocked/);
  });

  it('falls back to the original message for unknown errors', () => {
    expect(friendlyAuthError({ code: 'something_new', message: 'Original' })).toBe('Original');
  });
});

describe('isExistingAccount', () => {
  it('matches both codes Supabase uses', () => {
    expect(isExistingAccount({ code: 'user_already_exists', message: '' })).toBe(true);
    expect(isExistingAccount({ code: 'email_exists', message: '' })).toBe(true);
    expect(isExistingAccount({ code: 'invalid_credentials', message: '' })).toBe(false);
  });
});

describe('validateCredentials', () => {
  it('rejects a malformed email', () => {
    expect(validateCredentials('nope', 'secret1', false)).toBe('Enter a valid email address.');
    expect(validateCredentials('a@b', 'secret1', false)).toBe('Enter a valid email address.');
  });

  it('enforces password length only when creating an account', () => {
    expect(validateCredentials('a@b.co', '123', true)).toMatch(/at least 6/);
    expect(validateCredentials('a@b.co', '123', false)).toBeNull();
    expect(validateCredentials(' a@b.co ', '123456', true)).toBeNull();
  });
});
