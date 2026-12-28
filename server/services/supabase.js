import { createClient } from '@supabase/supabase-js';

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
  const authClient = createClient(config.SUPABASE_URL, config.SUPABASE_PUBLISHABLE_KEY, {
    global: { fetch: supabaseFetch },
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
  });

  return {
    verifyUser: (token) => authClient.auth.getUser(token),
    // Every database request carries the verified user's JWT so RLS remains active.
    forUser: (token) => createClient(config.SUPABASE_URL, config.SUPABASE_PUBLISHABLE_KEY, {
      global: { fetch: supabaseFetch },
      accessToken: async () => token,
    }),
  };
}
