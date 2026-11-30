export function isObfuscatedDuplicateSignUp(
  user: { identities?: unknown[] | null } | null | undefined,
): boolean {
  return Boolean(user && Array.isArray(user.identities) && user.identities.length === 0)
}

export function formatSignInError(message: string, code?: string): string {
  if (code === 'invalid_credentials' || message === 'Invalid login credentials') {
    return 'Wrong email or password.'
  }
  if (code === 'email_not_confirmed' || /email not confirmed/i.test(message)) {
    return 'Please confirm your email address first — check your inbox (and spam folder).'
  }
  if (code === 'over_request_rate_limit' || /rate limit|too many requests/i.test(message)) {
    return 'Too many login attempts. Please wait a minute and try again.'
  }
  if (code === 'unexpected_failure' || /database error/i.test(message)) {
    return 'Authentication service encountered a temporary database error. Please try again shortly.'
  }
  return message || 'Could not sign in. Please try again.'
}

export function formatSignUpError(message: string, code?: string, status?: number): string {
  if (
    code === 'user_already_exists' ||
    code === 'email_exists' ||
    /already registered|already exists/i.test(message)
  ) {
    return 'An account with this email already exists. Log in instead.'
  }
  if (
    code === 'over_email_send_rate_limit' ||
    code === 'over_request_rate_limit' ||
    status === 429 ||
    /rate limit/i.test(message)
  ) {
    return 'Too many sign-up or email confirmation requests. Please wait a few minutes and try again.'
  }
  if (
    code === 'unexpected_failure' ||
    status === 500 ||
    /database error|confirmation token|saving new user/i.test(message)
  ) {
    return 'Could not create confirmation token due to a Supabase Auth database migration issue (one_time_tokens). Restart the Supabase project in Dashboard → Settings → General, or disable "Confirm email" under Authentication → Providers → Email.'
  }
  return message || 'Could not create your account. Please try again.'
}
