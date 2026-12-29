import { afterEach, describe, expect, it, vi } from 'vitest';
import { createSupabaseServices, supabaseFetch } from '../server/services/supabase.js';

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  vi.useRealTimers();
});

describe('Supabase server connections', () => {
  it('uses the secret only for username resolution and the publishable key for password verification', async () => {
    const fetcher = vi.fn(async (url) => {
      const body = String(url).includes('/rpc/resolve_username_login') ? 'mika@example.invalid' : { code: 'invalid_credentials', msg: 'Invalid login credentials' };
      return new Response(JSON.stringify(body), { status: String(url).includes('/rpc/') ? 200 : 400, headers: { 'Content-Type': 'application/json' } });
    });
    vi.stubGlobal('fetch', fetcher);
    const services = createSupabaseServices({ SUPABASE_URL: 'https://example.supabase.co', SUPABASE_PUBLISHABLE_KEY: 'sb_publishable_test-only', SUPABASE_SECRET_KEY: 'sb_secret_server-only' });
    await services.signInWithUsername('mika_1', '  exact password  ');
    const [lookup, login] = fetcher.mock.calls;
    expect(String(lookup[0])).toContain('/rpc/resolve_username_login');
    expect(new Headers(lookup[1].headers).get('apikey')).toBe('sb_secret_server-only');
    expect(JSON.parse(lookup[1].body)).toEqual({ p_username: 'mika_1' });
    expect(String(login[0])).toContain('/auth/v1/token?grant_type=password');
    expect(new Headers(login[1].headers).get('apikey')).toBe('sb_publishable_test-only');
    expect(JSON.parse(login[1].body)).toMatchObject({ email: 'mika@example.invalid', password: '  exact password  ' });
  });

  it('still uses Auth for unknown usernames and makes no lookup without server configuration', async () => {
    const fetcher = vi.fn(async (url) => new Response(JSON.stringify(String(url).includes('/rpc/') ? null : { code: 'invalid_credentials', msg: 'Invalid login credentials' }), { status: String(url).includes('/rpc/') ? 200 : 400, headers: { 'Content-Type': 'application/json' } }));
    vi.stubGlobal('fetch', fetcher);
    const base = { SUPABASE_URL: 'https://example.supabase.co', SUPABASE_PUBLISHABLE_KEY: 'sb_publishable_test-only' };
    expect((await createSupabaseServices(base).signInWithUsername('missing', 'password')).error.code).toBe('username_login_unavailable');
    expect(fetcher).not.toHaveBeenCalled();
    await createSupabaseServices({ ...base, SUPABASE_SECRET_KEY: 'sb_secret_server-only' }).signInWithUsername('missing', 'password');
    expect(fetcher).toHaveBeenCalledTimes(2);
    expect(JSON.parse(fetcher.mock.calls[1][1].body).email).toMatch(/@username-login\.invalid$/);
  });

  it('verifies sessions remotely and preserves the user token on database requests', async () => {
    const fetcher = vi.fn(async (url) => new Response(JSON.stringify(
      String(url).includes('/auth/v1/user') ? { id: 'verified-user' } : [],
    ), { status: 200, headers: { 'Content-Type': 'application/json' } }));
    vi.stubGlobal('fetch', fetcher);
    const services = createSupabaseServices({ SUPABASE_URL: 'https://example.supabase.co', SUPABASE_PUBLISHABLE_KEY: 'sb_publishable_test-only' });
    const result = await services.verifyUser('user-session-token');
    expect(result.data.user.id).toBe('verified-user');
    await services.forUser('user-session-token').from('profiles').select('id');
    expect(fetcher).toHaveBeenCalledTimes(2);
    for (const [, init] of fetcher.mock.calls) {
      const headers = new Headers(init.headers);
      expect(headers.get('Authorization')).toBe('Bearer user-session-token');
      expect(headers.get('apikey')).toBe('sb_publishable_test-only');
      expect(init.signal).toBeInstanceOf(AbortSignal);
    }
  });

  it('bounds a stalled connection and logs error codes without the request or credentials', async () => {
    vi.useFakeTimers();
    const log = vi.spyOn(console, 'error').mockImplementation(() => {});
    vi.stubGlobal('fetch', vi.fn((_url, { signal }) => new Promise((_resolve, reject) => {
      signal.addEventListener('abort', () => reject(signal.reason), { once: true });
    })));
    const request = supabaseFetch('https://example.supabase.co/auth/v1/user', { headers: { Authorization: 'Bearer private-token' } });
    const rejected = expect(request).rejects.toMatchObject({ name: 'TimeoutError' });
    await vi.advanceTimersByTimeAsync(10_000);
    await rejected;
    expect(JSON.stringify(log.mock.calls)).not.toContain('private-token');
    expect(log).toHaveBeenCalled();
  });

  it('preserves an upstream cancellation signal', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    vi.stubGlobal('fetch', vi.fn((_url, { signal }) => new Promise((_resolve, reject) => {
      signal.addEventListener('abort', () => reject(signal.reason), { once: true });
    })));
    const controller = new AbortController();
    const request = supabaseFetch('https://example.supabase.co/rest/v1/profiles', { signal: controller.signal });
    const rejected = expect(request).rejects.toMatchObject({ name: 'AbortError' });
    controller.abort();
    await rejected;
  });
});
