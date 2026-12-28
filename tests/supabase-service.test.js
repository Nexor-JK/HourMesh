import { afterEach, describe, expect, it, vi } from 'vitest';
import { createSupabaseServices, supabaseFetch } from '../server/services/supabase.js';

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  vi.useRealTimers();
});

describe('Supabase server connections', () => {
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
