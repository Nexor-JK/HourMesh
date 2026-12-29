import { createClient } from '@supabase/supabase-js';
import { randomUUID } from 'node:crypto';

export async function supabaseFetch(input, init = {}) {
  const deadline = AbortSignal.timeout(10_000);
  const signal = init.signal ? AbortSignal.any([init.signal, deadline]) : deadline;
  try {
    return await fetch(input, { ...init, signal });
  } catch (error) {
    console.error('Supabase connection failed', {
      name: error?.name,
      code: error?.code,
      cause: error?.cause?.code,
      causes: error?.cause?.errors?.map((cause) => cause.code),
    });
    throw error;
  }
}

export function createSupabaseServices(config) {
  const serverOptions = {
    global: { fetch: supabaseFetch },
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
  };
  const authClient = createClient(config.SUPABASE_URL, config.SUPABASE_PUBLISHABLE_KEY, {
    global: { fetch: supabaseFetch },
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
  });
  // This client only resolves a username through one service-only function.
  // All ordinary profile/workspace queries still use the caller's JWT and RLS.
  const loginDirectory = config.SUPABASE_SECRET_KEY
    ? createClient(config.SUPABASE_URL, config.SUPABASE_SECRET_KEY, serverOptions) : null;

  return {
    async signInWithUsername(username, password) {
      if (!loginDirectory) return { error: { code: 'username_login_unavailable', status: 503 } };
      const { data: email, error } = await loginDirectory.rpc('resolve_username_login', { p_username: username });
      if (error) return { error: { code: 'username_login_unavailable', status: 503 } };
      // Unknown usernames go through Auth too. Never reveal a matching email or
      // bypass Supabase's password verification, account bans, or rate limits.
      const isolatedAuth = createClient(config.SUPABASE_URL, config.SUPABASE_PUBLISHABLE_KEY, serverOptions);
      return isolatedAuth.auth.signInWithPassword({ email: email || `${randomUUID()}@username-login.invalid`, password });
    },
    verifyUser: (token) => authClient.auth.getUser(token),
    // Every database request carries the verified user's JWT so RLS remains active.
    forUser: (token) => createClient(config.SUPABASE_URL, config.SUPABASE_PUBLISHABLE_KEY, {
      global: { fetch: supabaseFetch },
      accessToken: async () => token,
    }),
  };
}
