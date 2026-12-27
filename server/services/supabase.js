import { createClient } from '@supabase/supabase-js';

export function createSupabaseServices(config) {
  const authClient = createClient(config.SUPABASE_URL, config.SUPABASE_PUBLISHABLE_KEY, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
  });

  return {
    verifyUser: (token) => authClient.auth.getUser(token),
    // Every database request carries the verified user's JWT so RLS remains active.
    forUser: (token) => createClient(config.SUPABASE_URL, config.SUPABASE_PUBLISHABLE_KEY, {
      accessToken: async () => token,
    }),
  };
}
