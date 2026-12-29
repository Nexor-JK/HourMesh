# Username and password login

The login page accepts either a username or email address plus a password. Registration collects a desired username, email, password, and matching confirmation. The username is normalized to lowercase and checked against the database's unique constraint when the confirmed account finishes its profile. Until then, the user signs in with email or their OAuth provider.

## Activation

1. Apply all four migrations in `supabase/migrations/` to project `xhixrlwfaozvxofpcibn`, including `20261229000100_username_login.sql`. Review the hosted schema first; do not rerun a foundation migration that already succeeded.
2. Put the existing project's server-only `sb_secret_...` key in the ignored local `.env` as `SUPABASE_SECRET_KEY`. In production, set the same variable in the server host's environment. Never prefix it with `VITE_`, paste it in chat, or commit it.
3. Restart the Express process so it reads the new environment variable.
4. Register with an email address you control, open the confirmation email, finish the profile, sign out, then log in with the claimed username and password. Also verify email login, duplicate usernames, wrong passwords, and password recovery.

On December 29, the saved CLI identity still received HTTP 403 for the exact HourMesh project after a renewed login was reported. It listed two different projects. `SUPABASE_SECRET_KEY` was not present in the local app environment. Therefore live username login has not been activated or claimed as verified. Local API/database/browser tests pass with isolated fixtures.

## How it works

`POST /api/auth/login` accepts a username and password. A server-only SQL function resolves the current Auth email from the profile username. Anonymous and authenticated browser roles cannot call it. The server then submits the password to Supabase Auth with the publishable client and returns only the resulting session tokens. It never returns the lookup email or saves/logs the password.

Each password attempt uses an isolated Supabase client, preventing shared session state between requests. Existing profile/workspace queries still carry the user's JWT and use RLS. The secret client only performs the private login lookup. Wrong usernames, wrong passwords, and account failures return the same login error; the endpoint limits attempts. Email login continues to use Supabase directly.

Do not create a public username/email directory, grant the lookup function to `anon`, or add a role field to signup. OAuth-only users must establish an HourMesh password through verified recovery before using password login; this never changes their Google/GitHub password.

References: [Supabase password login](https://supabase.com/docs/reference/javascript/auth-signinwithpassword), [server-only API keys](https://supabase.com/docs/guides/getting-started/api-keys).
