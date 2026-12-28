# HourMesh

Track your time. Stay connected.

HourMesh is a browser-based daily time record and collaboration app for interns and friends. The project follows `HourMesh_JavaScript_Web_Development_Plan.docx`: HTML, CSS, vanilla JavaScript, Vite, Express, and Supabase.

## Current implementation

- Separate Log in and Sign up pages with email/password and Google/GitHub options.
- Email confirmation, confirmation resend, forgot/reset password, callback handling, session restoration, and sign-out through Supabase Auth.
- Create-account completion with a unique username, display name, time zone, privacy acknowledgment, and a private editable profile.
- Express API that verifies tokens with Supabase Auth and uses request-scoped database clients with the user's JWT.
- Versioned migrations for the planned data model, with RLS on all 14 tables. Only the profile feature is enabled; DTR/social tables have no client permissions yet.
- Database and API tests, ESLint, production build, GitHub Actions, and a Render deployment definition.

**Hosted database setup is pending.** Google and GitHub are enabled and the Supabase project is reachable. The hosted profiles endpoint reports a missing table (`PGRST205`). The current CLI account cannot access project `xhixrlwfaozvxofpcibn`, so this workspace has not applied the migrations remotely. The publishable key alone cannot change schema.

Email authentication is enabled on the hosted project and requires confirmation. **Brevo** is the selected SMTP provider for password-reset and confirmation emails; follow [the Brevo setup guide](docs/BREVO_SETUP.md). Email delivery, templates, redirects, and the profile migrations still need to be verified/configured there. Local configuration does not change the hosted project.

## Account flows

- **Sign up:** `/signup` → email confirmation → `/create-account` → save username/profile → `/account`.
- **Log in:** `/login` → existing profile, or resume profile setup if it was unfinished.
- **Forgot password:** `/forgot-password` → email link → `/reset-password` → save the new password.
- **Google/GitHub:** choose a provider on either Log in or Sign up; new users finish profile setup after authentication.

Passwords go directly to Supabase Auth. The app never places them in profile records, logs, URLs, or custom browser storage. New passwords require at least 12 characters and matching confirmation. Profile creation is never reported as complete until its database write succeeds.

## Run locally

Use Node.js 24 LTS.

```sh
npm ci
```

Copy `.env.example` to `.env` if it does not already exist. The project URL and publishable key are already included; these are public configuration values. Then:

```sh
npm run dev
```

Open **http://localhost:5173**. Vite proxies `/api` to Express on port 3000. To test the built app:

```sh
npm run build
npm start
```

Open **http://localhost:3000**. Stop an existing development server before running `npm start` on the same port. If PowerShell blocks `npm.ps1` or `npx.ps1`, use `npm.cmd` and `npx.cmd`; no execution-policy change is necessary.

## Activate Supabase authentication

See **[the setup guide](docs/SUPABASE_SETUP.md)** for exact provider callbacks, app redirects, and migration commands. Local Supabase initialization is already complete.

```sh
npx supabase login
npx supabase link --project-ref xhixrlwfaozvxofpcibn
npx supabase db push --dry-run
npx supabase db push
```

Log in with an account that has access to the supplied project. Review the migration before applying it to a nonempty database. Google and GitHub client IDs/secrets belong in Supabase's provider settings, never in browser code or Git.

## Checks

```sh
npm run check
```

Runs ESLint, Vitest, and the Vite build. The database suite applies all migrations to an isolated PostgreSQL instance via PGlite, simulates Supabase roles/identity helpers, and checks ownership, write restrictions, consent, uniqueness, and closed feature tables. Auth tests cover email/session transitions, confirmation and recovery callbacks, safe errors, and browser route refreshes. These checks do not replace real email delivery, OAuth, hosted PostgREST, or production infrastructure tests.

Automated validation passes: **82 tests**, lint, production build, and Supabase config validation. Browser checks cover signup validation, confirmation/resend, profile completion and username conflicts, returning-user login, sign-out, and password recovery. These checks use isolated mock accounts and email responses; no test emails are sent and no real users are created. Real hosted profile integration and email delivery remain pending the setup above.

If the API says sign-in verification is unavailable, inspect its terminal for the redacted connection error code. `EACCES` means the server process was denied outbound network access: restart it in a terminal that can reach the configured Supabase HTTPS endpoint. Keep token verification and TLS enabled. A `PROFILE_SETUP_REQUIRED` response instead means the database migrations still need to be applied. Both conditions were identified separately during local troubleshooting.

## Project layout

```text
client/                HTML, CSS, vanilla JavaScript, Supabase browser auth
server/                Express routes, authentication middleware, services
supabase/migrations/   Versioned PostgreSQL schema and permissions
tests/                 API and database permission tests
docs/                  Setup, architecture, and implementation roadmap
.github/workflows/     CI checks
```

Configuration is provided at runtime through `/api/config`, so the browser bundle contains no server secrets. Normal API requests do not use an admin key or direct database connection.

## Next milestones

See [the implementation roadmap](docs/PROJECT_PLAN.md) for server-timestamped clock actions, daily totals, auditable edits, friends/blocks, groups, and a shared DTR board. Those features need validated SQL transactions and access tests before their table permissions are enabled.

Before a beta: publish the operator identity, monitored support contact, retention/deletion policy, and final privacy notice; establish an invitation gate; test two real OAuth users; and verify production redirects. The development privacy page deliberately identifies these unfinished items. No deployment or public beta has been launched.
