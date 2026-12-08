// Plain-language messages for sign-in failures. Codes are Supabase Auth's documented error codes;
// a dropped connection arrives as an AuthRetryableFetchError. Anything unknown keeps its own message.
type AuthFailure = { code?: string; name?: string; message: string };

export function friendlyAuthError(err: AuthFailure): string {
  if (err.name === 'AuthRetryableFetchError') {
    return "Can't reach the server. Check your connection and try again.";
  }
  switch (err.code) {
    case 'invalid_credentials':
      return 'Wrong email or password.';
    case 'email_not_confirmed':
      return 'Confirm your email first: check your inbox for the link.';
    case 'over_request_rate_limit':
    case 'over_email_send_rate_limit':
      return 'Too many attempts. Wait a few minutes and try again.';
    case 'signup_disabled':
    case 'email_provider_disabled':
      return 'New accounts are turned off right now.';
    case 'user_banned':
      return 'This account has been blocked.';
    default:
      // Includes weak_password: the server's message states the project's actual password rules.
      return err.message;
  }
}

// True when sign-up failed only because the email already has an account.
export function isExistingAccount(err: AuthFailure): boolean {
  return err.code === 'user_already_exists' || err.code === 'email_exists';
}

// Checks typed credentials before any network call. Returns a message, or null when fine.
// A password's length is only enforced on sign-up: an old account's rules may differ.
export function validateCredentials(email: string, password: string, creating: boolean): string | null {
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) return 'Enter a valid email address.';
  if (creating && password.length < 6) return 'Use a password of at least 6 characters.';
  return null;
}
