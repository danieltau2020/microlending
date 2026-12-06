// src/lib/errors.js
export function friendlyError(err, fallback = 'Something went wrong. Please try again.') {
  if (!err) return fallback;

  // Server-side / transient failures (e.g. email sending hiccup during signup)
  if (err?.status === 500 || err?.name === 'AuthRetryableFetchError' || err?.statusCode === 500) {
    return 'Our servers are busy right now. Please try again in a moment.';
  }

  const raw = String(
    typeof err === 'string' ? err
      : (err.message || err.error_description || err.error || err.msg || JSON.stringify(err))
  ).toLowerCase();

  if (raw.includes('duplicate key') || raw.includes('unique constraint') || raw.includes('already'))
    return 'This has already been submitted. Please refresh the page and check its status.';
  if (raw.includes('invalid schema') || (raw.includes('bucket') && raw.includes('not found')) || raw.includes('storage'))
    return 'We couldn\'t upload your file. Please try again, or use a smaller image.';
  if (raw.includes('rate limit') || raw.includes('too many'))
    return 'Too many attempts right now. Please wait a minute and try again.';
  if (raw.includes('already registered') || raw.includes('user already'))
    return 'This email is already registered. Please sign in instead.';
  if (raw.includes('invalid login') || raw.includes('invalid email or password'))
    return 'Incorrect email or password. Please check and try again.';
  if (raw.includes('not confirmed') || raw.includes('not been confirmed'))
    return 'Please verify your email first. Check your inbox for the code.';
  if (raw.includes('expired'))
    return 'This link or code has expired. Please request a new one.';
  if (raw.includes('failed to fetch') || raw.includes('network') || raw.includes('fetch failed'))
    return 'Connection problem. Please check your internet and try again.';
  if (raw.includes('permission') || raw.includes('row-level security') || raw.includes('rls'))
    return 'You don\'t have permission to do this.';
  if (raw.includes('foreign key') || raw.includes('violates'))
    return 'Please complete the previous step first, then try again.';
  if (raw.includes('jwt') || raw.includes('token') || raw.includes('session'))
    return 'Your session expired. Please sign in again.';

  // If the raw string is itself technical (contains code-like tokens), hide it
  if (/[{}]|42\d{3}|constraint|relation|operator|does not exist/i.test(raw))
    return fallback;

  return raw.charAt(0).toUpperCase() + raw.slice(1);
}