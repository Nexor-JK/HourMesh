import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createAuth, validateNewPassword, validateUsername } from '../client/src/auth.js';

const methods = vi.hoisted(() => ({
  getSession: vi.fn(), exchangeCodeForSession: vi.fn(), verifyOtp: vi.fn(),
  signInWithPassword: vi.fn(), signUp: vi.fn(), signInWithOAuth: vi.fn(),
  resend: vi.fn(), resetPasswordForEmail: vi.fn(), updateUser: vi.fn(),
  setSession: vi.fn(),
}));
vi.mock('@supabase/supabase-js', () => ({ createClient: () => ({ auth: methods }) }));

const config = { supabaseUrl: 'https://example.supabase.co', supabasePublishableKey: 'sb_publishable_test' };
const session = { user: { id: 'test-user' }, access_token: 'test-session' };
let history;
let browser;

beforeEach(() => {
  vi.resetAllMocks();
  browser = { location: new URL('https://hourmesh.example/login') };
  history = { replaceState: vi.fn((_state, _title, path) => { browser.location = new URL(path, browser.location.origin); }) };
  browser.history = history;
  vi.stubGlobal('window', browser);
  methods.getSession.mockResolvedValue({ data: { session }, error: null });
});

afterEach(() => { vi.unstubAllGlobals(); });

describe('email login and account creation', () => {
  it('collects a normalized username suggestion at signup without granting access', async () => {
    methods.signUp.mockResolvedValue({ data: { session: null }, error: null });
    await createAuth(config).signUpWithEmail(' mika@example.invalid ', 'a long password', ' MIKA_1 ');
    expect(methods.signUp).toHaveBeenCalledWith({ email: 'mika@example.invalid', password: 'a long password', options: { emailRedirectTo: 'https://hourmesh.example/auth/callback', data: { requested_username: 'mika_1' } } });
    expect(validateUsername('a')).not.toBe('');
    expect(validateUsername('1name')).not.toBe('');
    expect(validateUsername('valid_name')).toBe('');
  });

  it('logs in by username through the private server endpoint and restores the Supabase session', async () => {
    const fetchMock = vi.fn().mockResolvedValue({ ok: true, json: async () => ({ access_token: 'access', refresh_token: 'refresh' }) });
    vi.stubGlobal('fetch', fetchMock);
    methods.setSession.mockResolvedValue({ data: { session }, error: null });
    expect(await createAuth(config).logIn(' MIKA_1 ', '  password spaces  ')).toEqual(session);
    expect(fetchMock).toHaveBeenCalledWith('/api/auth/login', expect.objectContaining({ method: 'POST', body: JSON.stringify({ username: 'mika_1', password: '  password spaces  ' }), credentials: 'omit' }));
    expect(methods.setSession).toHaveBeenCalledWith({ access_token: 'access', refresh_token: 'refresh' });
    expect(methods.signInWithPassword).not.toHaveBeenCalled();
  });

  it('retains direct email login and never establishes a session after a rejected username login', async () => {
    methods.signInWithPassword.mockResolvedValue({ data: { session }, error: null });
    expect(await createAuth(config).logIn('mika@example.invalid', 'password')).toEqual(session);
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok: false, json: async () => ({ error: 'The username or password is incorrect. Please try again.' }) }));
    await expect(createAuth(config).logIn('mika_1', 'wrong')).rejects.toThrow('username or password');
    expect(methods.setSession).not.toHaveBeenCalled();
  });
  it('keeps signup awaiting confirmation when Supabase returns no session', async () => {
    methods.signUp.mockResolvedValue({ data: { user: { id: 'pending-user' }, session: null }, error: null });
    const result = await createAuth(config).signUpWithEmail('  alex@example.com ', '  a long password  ');
    expect(result).toBeNull();
    expect(methods.signUp).toHaveBeenCalledWith({
      email: 'alex@example.com', password: '  a long password  ',
      options: { emailRedirectTo: 'https://hourmesh.example/auth/callback' },
    });
  });

  it('handles projects that return a session immediately after signup', async () => {
    methods.signUp.mockResolvedValue({ data: { session }, error: null });
    expect(await createAuth(config).signUpWithEmail('alex@example.com', 'a long password')).toEqual(session);
  });

  it('logs in existing users without imposing new-signup password rules', async () => {
    methods.signInWithPassword.mockResolvedValue({ data: { session }, error: null });
    expect(await createAuth(config).logInWithEmail(' alex@example.com ', 'legacy1')).toEqual(session);
    expect(methods.signInWithPassword).toHaveBeenCalledWith({ email: 'alex@example.com', password: 'legacy1' });
    expect(methods.signUp).not.toHaveBeenCalled();
  });

  it('distinguishes unconfirmed email from an invalid password without showing raw Auth errors', async () => {
    methods.signInWithPassword.mockResolvedValue({ data: {}, error: { code: 'email_not_confirmed', message: 'private server detail' } });
    await expect(createAuth(config).logInWithEmail('alex@example.com', 'a long password')).rejects.toMatchObject({
      code: 'email_not_confirmed', message: 'Confirm your email before logging in. You can resend the confirmation below.',
    });
    methods.signInWithPassword.mockResolvedValue({ data: {}, error: { code: 'invalid_credentials', message: 'private server detail' } });
    await expect(createAuth(config).logInWithEmail('alex@example.com', 'wrong')).rejects.toThrow('The email or password is incorrect.');
  });

  it('does not treat an unsuccessful login as a completed account session', async () => {
    methods.signInWithPassword.mockResolvedValue({ data: { session: null }, error: null });
    await expect(createAuth(config).logInWithEmail('alex@example.com', 'password')).rejects.toThrow('could not be completed');
  });

  it('validates new passwords and matching confirmation without trimming them', async () => {
    expect(validateNewPassword('a long password ', 'a long password')).toBe('Your passwords do not match.');
    expect(validateNewPassword('a long password ', 'a long password ')).toBe('');
    await expect(createAuth(config).signUpWithEmail('alex@example.com', 'short')).rejects.toThrow('at least 12');
    await expect(createAuth(config).updatePassword('short')).rejects.toThrow('at least 12');
    expect(methods.signUp).not.toHaveBeenCalled();
    expect(methods.updateUser).not.toHaveBeenCalled();
  });

  it('resends confirmation to the same fixed callback and surfaces email rate limits', async () => {
    methods.resend.mockResolvedValue({ error: null });
    await createAuth(config).resendConfirmation(' alex@example.com ');
    expect(methods.resend).toHaveBeenCalledWith({ type: 'signup', email: 'alex@example.com', options: { emailRedirectTo: 'https://hourmesh.example/auth/callback' } });
    methods.resend.mockResolvedValue({ error: { status: 429, code: 'over_email_send_rate_limit' } });
    await expect(createAuth(config).resendConfirmation('alex@example.com')).rejects.toThrow('wait before requesting another email');
  });
});

describe('confirmation and recovery callbacks', () => {
  it('exchanges a PKCE callback once and removes its credentials from history', async () => {
    browser.location = new URL('https://hourmesh.example/auth/callback?code=one-time-code&next=https://outside.example');
    methods.exchangeCodeForSession.mockResolvedValue({ data: { session, redirectType: null }, error: null });
    expect(await createAuth(config).restoreSession()).toEqual({ session, recovery: false });
    expect(methods.exchangeCodeForSession).toHaveBeenCalledWith('one-time-code');
    expect(browser.location.href).toBe('https://hourmesh.example/login');
  });

  it('recognizes recovery from the SDK result, including a generic callback destination', async () => {
    browser.location = new URL('https://hourmesh.example/auth/callback?code=recovery-code');
    methods.exchangeCodeForSession.mockResolvedValue({ data: { session, redirectType: 'recovery' }, error: null });
    expect(await createAuth(config).restoreSession()).toEqual({ session, recovery: true });
  });

  it('verifies confirmation email token hashes for links opened in another browser', async () => {
    browser.location = new URL('https://hourmesh.example/auth/callback?token_hash=one-time-hash&type=email');
    methods.verifyOtp.mockResolvedValue({ data: { session }, error: null });
    expect(await createAuth(config).restoreSession()).toEqual({ session, recovery: false });
    expect(methods.verifyOtp).toHaveBeenCalledWith({ token_hash: 'one-time-hash', type: 'email' });
    expect(methods.exchangeCodeForSession).not.toHaveBeenCalled();
    expect(browser.location.search).toBe('');
  });

  it('keeps recovery on the password-reset screen and never follows a next URL', async () => {
    browser.location = new URL('https://hourmesh.example/reset-password?token_hash=recovery-hash&type=recovery&next=https://outside.example');
    methods.verifyOtp.mockResolvedValue({ data: { session }, error: null });
    expect(await createAuth(config).restoreSession()).toEqual({ session, recovery: true });
    expect(browser.location.href).toBe('https://hourmesh.example/reset-password');
  });

  it('clears expired callback details before reporting the error', async () => {
    browser.location = new URL('https://hourmesh.example/reset-password?code=expired');
    methods.exchangeCodeForSession.mockResolvedValue({ data: {}, error: { message: 'secret details' } });
    await expect(createAuth(config).restoreSession()).rejects.toThrow('link has expired');
    expect(browser.location.search).toBe('');
    expect(methods.getSession).not.toHaveBeenCalled();
  });

  it('rejects unexpected verification types and cleans callback error fragments', async () => {
    browser.location = new URL('https://hourmesh.example/auth/callback?token_hash=token&type=unexpected');
    await expect(createAuth(config).restoreSession()).rejects.toThrow('not supported');
    expect(methods.verifyOtp).not.toHaveBeenCalled();
    browser.location = new URL('https://hourmesh.example/auth/callback#error=access_denied&error_description=private');
    await expect(createAuth(config).restoreSession()).rejects.toThrow('cancelled');
    expect(browser.location.hash).toBe('');
  });

  it('requests a reset without exposing whether the email exists and updates passwords through Auth', async () => {
    methods.resetPasswordForEmail.mockResolvedValue({ data: {}, error: null });
    methods.updateUser.mockResolvedValue({ data: { user: session.user }, error: null });
    const auth = createAuth(config);
    await expect(auth.sendPasswordReset(' alex@example.com ')).resolves.toBeUndefined();
    expect(methods.resetPasswordForEmail).toHaveBeenCalledWith('alex@example.com', { redirectTo: 'https://hourmesh.example/reset-password' });
    await auth.updatePassword('a new long password');
    expect(methods.updateUser).toHaveBeenCalledWith({ password: 'a new long password' });
  });
});
