import test from 'node:test';
import assert from 'node:assert/strict';
import {
  formatSignInError,
  formatSignUpError,
  isObfuscatedDuplicateSignUp,
} from '@/lib/auth/errors';

test('isObfuscatedDuplicateSignUp detects empty identities array only', () => {
  assert.equal(isObfuscatedDuplicateSignUp({ identities: [] }), true);
  assert.equal(isObfuscatedDuplicateSignUp({ identities: [{ id: '1' }] }), false);
  assert.equal(isObfuscatedDuplicateSignUp(null), false);
  assert.equal(isObfuscatedDuplicateSignUp({}), false);
});

test('formatSignInError maps common auth errors cleanly', () => {
  assert.equal(formatSignInError('Invalid login credentials'), 'Wrong email or password.');
  assert.equal(
    formatSignInError('Email not confirmed', 'email_not_confirmed'),
    'Please confirm your email address first — check your inbox (and spam folder).',
  );
  assert.equal(
    formatSignInError('Request rate limit reached', 'over_request_rate_limit'),
    'Too many login attempts. Please wait a minute and try again.',
  );
  assert.equal(
    formatSignInError('Database error querying schema', 'unexpected_failure'),
    'Authentication service encountered a temporary database error. Please try again shortly.',
  );
});

test('formatSignUpError maps duplicate emails, rate limits, and confirmation token DB errors cleanly', () => {
  assert.equal(
    formatSignUpError('User already registered', 'user_already_exists'),
    'An account with this email already exists. Log in instead.',
  );
  assert.equal(
    formatSignUpError('Email rate limit exceeded', 'over_email_send_rate_limit', 429),
    'Too many sign-up or email confirmation requests. Please wait a few minutes and try again.',
  );
  assert.match(
    formatSignUpError('Database error creating confirmation token', 'unexpected_failure', 500),
    /one_time_tokens/,
  );
});
