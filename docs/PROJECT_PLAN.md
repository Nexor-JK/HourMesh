# HourMesh implementation plan

Source of truth: `HourMesh_JavaScript_Web_Development_Plan.docx`, dated December 27, 2026. The user selected app setup, Supabase schema, and Google/GitHub sign-in for the first implementation.

December 28 update: the user additionally requested separate Log in, Sign up, and Create account flows, and selected email/password support alongside Google/GitHub.

Brevo is the selected delivery provider for password-reset emails, integrated through Supabase custom SMTP. This also carries Supabase signup confirmations; Supabase continues to own account credentials and one-time recovery links.

## Product and architecture

HourMesh combines personal daily time records with friends, equal-member groups, chat, and a read-only shared DTR board. It is a responsive browser app, with no native app or payroll scope.

```text
Browser: HTML / CSS / vanilla JS
  ├── Supabase Auth: email/password + Google + GitHub, email verification, PKCE
  └── Express /api with the user's access token
        ├── Auth.getUser(token): verify identity
        └── Request-scoped Supabase client: user's JWT + RLS/RPC
              └── PostgreSQL: validation, ownership, transactions
```

Vite builds `client/` into `dist/`. Express serves that build and the API on one origin in production. Vite proxies the API in development. Admin keys are not used for ordinary user requests.

## Phase 1: foundation

Implemented locally:

- Separate login/signup pages, email/password signup and login, confirmation/resend, password recovery, Google/GitHub callbacks, session restoration, and local-device sign-out.
- Authenticated users without a profile resume the explicit Create account form. Returning users open their saved profile. Passwords are verified by Supabase Auth, with a private server-side lookup for username login; confirmation/recovery links are removed from browser history after capture.
- Unique lowercase username (3–24 characters, first character a letter), display name, default Asia/Manila time zone, versioned privacy acknowledgment.
- Owner-only profile reading and SQL-validated onboarding/profile updates. Username remains fixed in the current settings UI.
- RLS on every planned table, denied direct client writes, safe text rendering, rate limiting, bounded JSON payloads, production security headers, and `no-store` API responses.
- ESLint, API tests, SQL permission tests with PGlite, production build, CI definition, and Render definition.

Google/GitHub and email authentication are enabled on the hosted project, with email confirmation required. Still requires external setup: hosted migrations, Brevo SMTP and email templates/delivery, redirect verification, and real authentication/profile integration tests. The current CLI account still cannot access the supplied project; the public profiles endpoint reports `PGRST205`. The development API's separate outbound-network denial (`EACCES`) was fixed by restarting it with network access.

## Schema state

| Tables | Purpose | Current client access |
| --- | --- | --- |
| profiles | Username, display name, time zone, consent | Select own row; write through two validated RPCs |
| time_logs, daily_records | Events and calculated daily totals | Denied |
| friendships, blocks | Friend requests and blocking | Denied |
| groups, memberships, group_invites | Equal membership, consent, invitations | Denied |
| messages | Paginated group chat | Denied |
| edit_history | Before/after history for record changes | Denied |
| removal_votes, removal_vote_eligibility, ballots | Later community voting and eligibility snapshot | Denied |
| reports | Later abuse reporting | Denied |

Indexes support user/date lookups, group message pagination, membership checks, reverse blocking, and unique friend pairs. A group's creator is attribution, not an administrator. The schema intentionally has no Realtime publication or sensitive broadcast payloads in this phase.

## Phase 2: personal DTR

- Enforce `clock_in → break_out → break_in → clock_out`, repeat breaks, and clock-out without breaks. Use database timestamps and transactions to serialize concurrent actions.
- Add a per-user request ID for safe retries. Never show a failed request as success.
- Store UTC; calculate actual elapsed durations and split overnight intervals across local dates. Separate confirmed completed totals from live unfinished timers.
- Expose owner-only history and daily/weekly/monthly totals.
- Implement validated edits/deletions with restricted before/after audit history and recalculation. Enable table permissions only alongside the required SQL behavior and tests.

## Phase 3: friends and groups

- Username search with a limited profile projection; requests, accept/decline/cancel, unfriend, and block.
- Equal-member groups, invitation flow, explicit DTR-sharing consent, and immediate access revocation when leaving.
- DTR visibility only for consenting current common-group members, with no block in either direction. Friendship alone grants no DTR access.
- Chat readable/sendable only by current members, with bilateral blocking and pagination.
- Private Realtime signals with no sensitive content, followed by authorized API refresh; polling fallback. Recheck access and clear UI on leave/removal, including cached channel cases.

## Readiness and later phases

The document targets January 1, 2027 for a controlled beta, subject to readiness. A personal-DTR-only beta is acceptable if social features are not secure and ready. Current implementation is the foundation, not a released beta.

Before inviting testers: publish operator identity, support contact, final privacy notice, retention and deletion procedure; configure an actual invitation gate; test unrelated/shared/blocked/removed accounts; verify mobile and desktop browsers; deploy staging; and establish rollback and feedback procedures.

The local tests exercise PostgreSQL permissions and API behavior. Real hosted Supabase integration, production deployment, Safari/Firefox/mobile-device testing, and load tests for at least 101 group members remain future work.

January follow-ups in the source plan: reports, filtering, self-service deletion with a server-only Admin API key, and community removal voting. Proposed voting rules are a 48-hour window, at least 20% turnout, and more than two-thirds in favor, with eligible-member snapshots excluding the target and server-side resolution. Review abuse prevention and retention implications before implementing this workflow.

Later optional work: offline queue, QR search, browser push, and PWA installation. Keep unfinished modules inaccessible until their requirements and tests pass.

## Workspace interface delivery — December 29, 2026

The three role interfaces and 28 pages are implemented. [INTERFACE_PLAN.md](INTERFACE_PLAN.md) defines each navigation item and the production/preview boundary. Live profile operations remain integrated. DTR, schedule, review, messaging, moderation, and administration interactions are development previews pending scoped backend transactions. [EMAIL_TEMPLATES.md](EMAIL_TEMPLATES.md) lists the 13 branded subjects and source files. Username registration/login implementation and activation steps are in [USERNAME_LOGIN.md](USERNAME_LOGIN.md).
