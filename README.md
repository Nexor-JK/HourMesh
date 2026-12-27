# HourMesh

Track your time. Stay connected.

HourMesh is a browser-based daily time record and collaboration app for interns and friends. The project follows `HourMesh_JavaScript_Web_Development_Plan.docx`: HTML, CSS, vanilla JavaScript, Vite, Express, and Supabase.

## Current implementation

- Responsive Google/GitHub sign-in page using Supabase Auth and PKCE.
- OAuth callback handling, session restoration, and sign-out.
- First-sign-in username onboarding, privacy acknowledgment, and a private editable profile.
- Express API that verifies tokens with Supabase Auth and uses request-scoped database clients with the user's JWT.
- A versioned migration for the planned data model, with RLS on all 14 tables. Only the profile feature is enabled; DTR/social tables have no client permissions yet.
- Database and API tests, ESLint, production build, GitHub Actions, and a Render deployment definition.

**Hosted setup is pending.** The supplied Supabase project is reachable, but Google and GitHub are disabled. The saved CLI account cannot access project `xhixrlwfaozvxofpcibn`, so the migration has not been applied remotely. The publishable key alone cannot change schema or enable providers.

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

## Activate Supabase and OAuth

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

Runs ESLint, Vitest, and the Vite build. The database suite applies the actual migration to an isolated PostgreSQL instance via PGlite, simulates Supabase roles/identity helpers, and checks ownership, write restrictions, consent, uniqueness, and closed feature tables. It does not replace testing real OAuth, hosted PostgREST, or production infrastructure.

Initial validation: 51 tests pass, lint/build pass, and the Supabase CLI validates the local config. Chromium smoke checks covered 1440×900 and 390×844 layouts, disabled-provider messages, cancelled OAuth, and simulated-session onboarding, username conflicts, profile updates, failed saves, text rendering, and sign-out. Real Google/GitHub login remains pending the hosted setup above.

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
