import { createClient } from '@supabase/supabase-js';

export const MIN_PASSWORD_LENGTH = 12;
export function validateUsername(username) {
  return typeof username === 'string' && /^[a-z][a-z0-9_]{2,23}$/.test(username.trim().toLowerCase()) ? '' : 'Use 3–24 letters, numbers, or underscores for your username. Start with a letter.';
}

export function validateNewPassword(password, confirmation) {
  if (password.length < MIN_PASSWORD_LENGTH) return 'Use at least 12 characters for your password.';
  if (password.length > 128) return 'Use a password with no more than 128 characters.';
  if (password !== confirmation) return 'Your passwords do not match.';
  return '';
}

function authFailure(error, fallback) {
  const messages = {
    invalid_credentials: 'The email or password is incorrect. Please try again.',
    email_not_confirmed: 'Confirm your email before logging in. You can resend the confirmation below.',
    weak_password: 'Choose a stronger password with at least 12 characters.',
    same_password: 'Choose a password you have not used for this account before.',
    signup_disabled: 'Account creation is unavailable right now. Please try again later.',
    email_provider_disabled: 'Email login is not available right now.',
    email_address_invalid: 'Enter a valid email address.',
    email_address_not_authorized: 'Email delivery is not available for this address yet. Please contact the app owner.',
    user_already_exists: 'We could not create this account. Try logging in or resetting your password.',
    over_email_send_rate_limit: 'Please wait before requesting another email.',
    over_request_rate_limit: 'Too many attempts. Please wait a moment and try again.',
    reauthentication_needed: 'Please request a new password reset link and try again.',
  };
  const failure = new Error(messages[error?.code] || (error?.status === 429 ? messages.over_request_rate_limit : fallback));
  failure.code = error?.code;
  return failure;
}

export function createAuth(config) {
  const supabase = createClient(config.supabaseUrl, config.supabasePublishableKey, {
    auth: { flowType: 'pkce', detectSessionInUrl: false, persistSession: true, autoRefreshToken: true },
  });

  const callbackUrl = (path = '/auth/callback') => `${window.location.origin}${path}`;
  const emailAddress = (email) => email.trim();

  return {
    supabase,
    async restoreSession() {
      const url = new URL(window.location.href);
      const code = url.searchParams.get('code');
      const tokenHash = url.searchParams.get('token_hash');
      const type = url.searchParams.get('type');
      const hash = new URLSearchParams(url.hash.slice(1));
      const failed = url.searchParams.has('error') || hash.has('error');
      let recovery = false;
      if (code || tokenHash || failed || hash.has('access_token')) {
        // Remove credentials/error payloads from browser history immediately.
        window.history.replaceState({}, '', url.pathname === '/reset-password' ? '/reset-password' : '/login');
        if (failed) throw new Error('This link was cancelled or has expired. Please try again or request a new email.');
        let result;
        if (code) {
          result = await supabase.auth.exchangeCodeForSession(code);
          recovery = result.data?.redirectType === 'recovery';
        } else if (tokenHash && ['email', 'signup', 'invite', 'email_change', 'recovery'].includes(type)) {
          result = await supabase.auth.verifyOtp({ token_hash: tokenHash, type });
          recovery = type === 'recovery';
        } else {
          throw new Error('This sign-in link is not supported. Please request a new link.');
        }
        if (result.error) throw new Error('This link has expired or could not be verified. Request a new link and open it in the browser where you started.');
      }
      const { data, error } = await supabase.auth.getSession();
      if (error) throw new Error('Your session could not be restored. Please sign in again.');
      return { session: data.session, recovery };
    },
    async providers() {
      const response = await fetch(`${config.supabaseUrl}/auth/v1/settings`, {
        headers: { apikey: config.supabasePublishableKey },
        cache: 'no-store', signal: AbortSignal.timeout(10_000),
      });
      if (!response.ok) throw new Error('We could not reach the sign-in service. Please try again.');
      const settings = await response.json();
      return { google: settings.external?.google === true, github: settings.external?.github === true };
    },
    async signIn(provider) {
      if (!['google', 'github'].includes(provider)) throw new Error('Choose Google or GitHub to continue.');
      const providers = await this.providers();
      if (!providers[provider]) throw new Error(`${provider === 'google' ? 'Google' : 'GitHub'} sign-in is not available yet. Please check back soon.`);
      const { error } = await supabase.auth.signInWithOAuth({
        provider,
        options: { redirectTo: callbackUrl() },
      });
      if (error) throw new Error('Sign-in could not start. Please try again.');
    },
    async logInWithEmail(email, password) {
      const { data, error } = await supabase.auth.signInWithPassword({ email: emailAddress(email), password });
      if (error) throw authFailure(error, 'We could not log you in. Check your connection and try again.');
      if (!data.session) throw new Error('Your login could not be completed. Please try again.');
      return data.session;
    },
    async logIn(identifier, password) {
      if (identifier.includes('@')) return this.logInWithEmail(identifier, password);
      const username = identifier.trim().toLowerCase();
      if (validateUsername(username)) throw new Error('The username or password is incorrect. Please try again.');
      let response;
      try {
        response = await fetch('/api/auth/login', {
          method: 'POST', headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ username, password }), cache: 'no-store', credentials: 'omit',
          signal: AbortSignal.timeout(25_000),
        });
      } catch { throw new Error('We could not reach the login service. Please try again.'); }
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || 'We could not log you in. Please try again.');
      const { data, error } = await supabase.auth.setSession({ access_token: result.access_token, refresh_token: result.refresh_token });
      if (error || !data.session) throw new Error('Your session could not be restored. Please log in again.');
      return data.session;
    },
    async signUpWithEmail(email, password, username) {
      const passwordError = validateNewPassword(password, password);
      if (passwordError) throw new Error(passwordError);
      if (username !== undefined && validateUsername(username)) throw new Error(validateUsername(username));
      const { data, error } = await supabase.auth.signUp({
        email: emailAddress(email), password,
        options: { emailRedirectTo: callbackUrl(), ...(username === undefined ? {} : { data: { requested_username: username.trim().toLowerCase() } }) },
      });
      if (error) throw authFailure(error, 'We could not create your account. Please try again in a moment.');
      return data.session;
    },
    async resendConfirmation(email) {
      const { error } = await supabase.auth.resend({
        type: 'signup', email: emailAddress(email),
        options: { emailRedirectTo: callbackUrl() },
      });
      if (error) throw authFailure(error, 'We could not send the confirmation email. Please try again later.');
    },
    async sendPasswordReset(email) {
      const { error } = await supabase.auth.resetPasswordForEmail(emailAddress(email), { redirectTo: callbackUrl('/reset-password') });
      if (error) throw authFailure(error, 'We could not send the reset email. Please try again later.');
    },
    async updatePassword(password) {
      const passwordError = validateNewPassword(password, password);
      if (passwordError) throw new Error(passwordError);
      const { data, error } = await supabase.auth.updateUser({ password });
      if (error) throw authFailure(error, 'Your password could not be updated. Please request a new reset link.');
      return data.user;
    },
  };
}
