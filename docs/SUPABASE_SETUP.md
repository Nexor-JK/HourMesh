# Supabase authentication setup

Project: `xhixrlwfaozvxofpcibn`  
Project URL: `https://xhixrlwfaozvxofpcibn.supabase.co`

## Confirmed state on December 28, 2026

The public Auth settings endpoint responds successfully with the supplied publishable key. Email authentication is enabled, email confirmation is required, and signups are allowed. Google and GitHub providers are both disabled. Local `supabase init` is complete. The previous attempt to link with the saved CLI account failed with “Your account does not have the necessary privileges to access this endpoint.” This workspace has not applied migrations or Auth configuration to the hosted project.

## 1. Connect an authorized account and apply the schema

From the repository root:

```sh
npx supabase login
npx supabase link --project-ref xhixrlwfaozvxofpcibn
npx supabase migration list
npx supabase db push --dry-run
npx supabase db push
```

Complete login with the Supabase account that owns this project or has appropriate project permissions. The Supabase plugin connected to that account is another way to apply the reviewed migration. Do not use another project's credentials or migrations.

The initial migration is `supabase/migrations/20261227000100_foundation.sql`. It creates the planned tables and activates only the profile operations. Review any existing hosted schema before applying it. Do not use `db reset --linked` for this setup; resetting a hosted database is unnecessary.

`20261228000100_email_auth_notice.sql` updates the default privacy-notice version for newly created profiles to cover email/password authentication. It preserves existing acknowledgments. Apply all pending migrations.

The provided direct PostgreSQL URL still contains `[YOUR-DATABASE-PASSWORD]`, so it is a template rather than a working connection. The app does not need that connection string. If the CLI requests a database password, enter it in its local prompt; do not put it in browser code or commit it.

## 2. Configure app redirects in Supabase

Open [Authentication → URL Configuration](https://supabase.com/dashboard/project/xhixrlwfaozvxofpcibn/auth/url-configuration).

For development, set Site URL to `http://localhost:5173`. Add the exact redirects you use:

```text
http://localhost:5173/auth/callback
http://127.0.0.1:5173/auth/callback
http://localhost:3000/auth/callback
http://127.0.0.1:3000/auth/callback
http://localhost:5173/reset-password
http://127.0.0.1:5173/reset-password
http://localhost:3000/reset-password
http://127.0.0.1:3000/reset-password
```

After deploying, set Site URL to the real HTTPS app origin and add both `https://YOUR-APP-HOST/auth/callback` and `https://YOUR-APP-HOST/reset-password`. Replace the placeholder with the actual host. Finish PKCE flows in the same browser and host where they started. The optional token-hash email templates below also support confirmation/recovery in a different browser.

The two callback types have different destinations:

| Setting | Destination |
| --- | --- |
| Google/GitHub provider callback | Supabase's `/auth/v1/callback` URL below |
| Supabase confirmation/OAuth app redirect | Your app's `/auth/callback` URL above |
| Supabase password-reset app redirect | Your app's `/reset-password` URL above |

## 3. Configure email and password

1. Keep the Email provider enabled and **Confirm email** enabled in Supabase Authentication settings. Match the app's minimum password length of **12** in the hosted password policy; client validation alone does not enforce the hosted policy.
2. Verify email delivery for the intended testers and configure SMTP for production. Delivery settings and Auth rate limits are managed by Supabase, not by Express.
3. In Supabase Authentication email templates, use `supabase/templates/confirmation.html` for **Confirm signup** and `supabase/templates/recovery.html` for **Reset password**. These templates send one-time token hashes to the app, which verifies them through the Supabase SDK. Local configuration already points to these files; hosted templates must be configured separately.
4. The default Supabase PKCE links are supported too. Keep the original browser open and use it to open the email link; otherwise request a new link or configure the token-hash templates.
5. Never add passwords to the `profiles` table or pass them through `/api/profile`. Supabase Auth manages credentials. The app sends profile details only after it has an authenticated session.

Reference: [Supabase password authentication](https://supabase.com/docs/guides/auth/passwords), [signup](https://supabase.com/docs/reference/javascript/auth-signup), [confirmation resend](https://supabase.com/docs/reference/javascript/auth-resend), and [password recovery](https://supabase.com/docs/reference/javascript/auth-resetpasswordforemail).

## 4. Configure Google

1. In [Google Auth Platform](https://console.cloud.google.com/auth/overview), choose the intended Cloud project and configure app branding, audience, and basic identity scopes. Add test users if the app is in testing mode.
2. Create an OAuth client with application type **Web application**.
3. Add `http://localhost:5173` to authorized JavaScript origins. Add `http://localhost:3000` if testing the built app, and later the production HTTPS origin.
4. Add this **authorized redirect URI**:

   ```text
   https://xhixrlwfaozvxofpcibn.supabase.co/auth/v1/callback
   ```

5. In [Supabase → Sign In / Providers](https://supabase.com/dashboard/project/xhixrlwfaozvxofpcibn/auth/providers), open Google, enter its client ID and client secret, enable the provider, and save.

Use only basic sign-in scopes (`openid`, email, profile). This app does not need Google Drive or other Google API access. Follow the current [Supabase Google guide](https://supabase.com/docs/guides/auth/social-sign-in/auth-google).

## 5. Configure GitHub

1. Create a [GitHub OAuth App](https://github.com/settings/applications/new) named HourMesh.
2. Set its homepage to `http://localhost:5173` during development (or the real production URL when ready).
3. Set **Authorization callback URL** to:

   ```text
   https://xhixrlwfaozvxofpcibn.supabase.co/auth/v1/callback
   ```

4. Generate a client secret.
5. In the Supabase provider page, open GitHub, enter the client ID and secret, enable it, and save.

Do not enable Device Flow or request repository permissions for this web sign-in flow. See the [Supabase GitHub guide](https://supabase.com/docs/guides/auth/social-sign-in/auth-github).

## 6. Test real users

- Sign up with email/password. Verify that no profile is created until email confirmation and the final Create account form are complete.
- Test confirmation resend, existing/unconfirmed email login, invalid passwords, and password reset. Check actual delivery; local mocks do not establish SMTP readiness.
- Sign in with Google, acknowledge the notice, choose a username, and finish account creation.
- Refresh, edit the display name/time zone, and sign out. Check that the profile disappears immediately.
- In a different browser profile, sign in with a different GitHub account. Check username collision handling and isolation from the first user's profile.
- Test cancellation, expired callbacks, and missing network connectivity. The UI must show a failure rather than a successful profile save.
- Test the intended same-email identity-linking behavior separately. Do not assume every Google/GitHub combination produces either a new or linked account. No manual identity-linking UI is implemented.
- Test the production origin after deployment, including refreshes on `/login`, `/signup`, `/create-account`, `/verify-email`, `/reset-password`, `/account`, and `/privacy`.

The app checks provider availability when a sign-in button is pressed and gives a readable message if the provider is disabled. Server API identity is verified with [Supabase `getUser`](https://supabase.com/docs/reference/javascript/auth-getuser). The callback uses the SDK's [PKCE flow](https://supabase.com/docs/guides/auth/sessions/pkce-flow).

## Optional: a fully local Supabase stack

The checked-in `supabase/config.jsonc` is local development configuration; editing it does not configure the hosted project. Email authentication and confirmation are enabled locally, with emails captured by the local mail service. Google/GitHub stay disabled locally until their test credentials exist. Docker is required for the normal local stack on Windows.

If using local Auth, configure separate development provider credentials and use `http://127.0.0.1:54321/auth/v1/callback` as the provider callback. Set `SUPABASE_AUTH_EXTERNAL_GOOGLE_CLIENT_ID`, `SUPABASE_AUTH_EXTERNAL_GOOGLE_SECRET`, `SUPABASE_AUTH_EXTERNAL_GITHUB_CLIENT_ID`, and `SUPABASE_AUTH_EXTERNAL_GITHUB_SECRET` in a local secret environment, then enable those providers in `supabase/config.jsonc`. Use the local URL and publishable key for the app. Do not push the entire local config to hosted Supabase as a shortcut; that could overwrite unrelated hosted settings.

## Deployment

`render.yaml` defines a free Node service that builds with `npm ci && npm run build`, serves with `npm start`, and checks `/api/health`. Supply the public Supabase key and a monitored support email in Render. The application binds to `0.0.0.0` and Render's `PORT`. Its Node version stays within the 24.x release line, matching this repository. See Render's [Blueprint reference](https://render.com/docs/blueprint-spec) and [Node version configuration](https://render.com/docs/node-version). Review hosting options before creating the service; this file has not been deployed.

Configure production OAuth redirects after the final URL exists. Complete the privacy and invitation requirements in `docs/PROJECT_PLAN.md` before sharing a beta.
