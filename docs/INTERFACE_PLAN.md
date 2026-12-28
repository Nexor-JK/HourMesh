# HourMesh interface and navigation plan

Approved direction, December 28, 2026: separate intern, supervisor, and platform administrator workspaces. This extends the original equal-member group design; a group creator does not automatically become a supervisor or administrator.

## Delivery sequence

1. Brand all six authentication emails and seven security notifications using HourMesh's forest, sage, and cream palette. Preserve each Supabase template's supported variables and callback behavior. Keep Brevo as the configured SMTP service.
2. Build one responsive application shell: sidebar, workspace navigation, page search, notifications, profile menu, mobile drawer, and consistent forms/tables/dialogs.
3. Build all intern, supervisor, and administrator screens with their empty, populated, validation, and access-denied states.
4. Connect the existing authenticated profile flow and trusted workspace-role lookup. Offer a clearly marked development preview with fictional records for unfinished workflows.
5. Verify navigation, direct URLs, mobile layouts, keyboard dialogs, form validation, role isolation, and email previews.

## Intern workspace

| Navigation | Definition | Main actions |
| --- | --- | --- |
| Overview | A concise view of the intern's current workday and progress. | View today's status, open the time record, inspect upcoming work. |
| My time record | Personal clock events and daily attendance history. | Clock in/out, start/end breaks, filter records, request a correction. |
| Schedule | Assigned shifts and important internship dates. | Browse weeks and inspect shift details. |
| Requests | The intern's submitted correction and leave requests. | Create a request, provide a reason, follow its review status. |
| People | Personal connections separate from supervisory access. | Search people, accept invitations, manage friends and blocks. |
| Groups | Equal-member collaboration with explicit record-sharing consent. | Create/join a group, inspect members, open its shared DTR board. |
| Messages | Conversations associated with groups. | Choose a thread and send a message. |
| Reports | Personal attendance summaries. | Choose a reporting period and export a summary. |
| Notifications | Changes and requests relevant to the intern. | Filter unread items and mark them read. |
| Settings | Personal profile, security, and privacy preferences. | Edit profile, review login methods, open password recovery and privacy controls. |

## Supervisor workspace

| Navigation | Definition | Main actions |
| --- | --- | --- |
| Overview | Attendance and pending reviews for assigned interns. | Inspect today's activity and open the review queue. |
| Interns | Roster of interns assigned to this supervisor. | Search/filter and inspect progress and assignment details. |
| Attendance | Attendance review limited to assigned interns. | Filter date/status and inspect a daily record. |
| Schedule | Planning for assigned cohorts. | Browse the week and draft a shift. |
| Requests | A review queue for time corrections and leave. | Read evidence and approve or decline with a note. |
| Reports | Attendance and completion summaries for assigned cohorts. | Filter the cohort and export a summary. |
| Messages | Group conversations involving the supervisor. | Read and send messages in joined groups. |
| Notifications | Schedule and review updates relevant to the supervisor. | Filter and mark items read. |
| Settings | The supervisor's own profile and account preferences. | Edit profile and review security/privacy settings. |

## Platform administrator workspace

| Navigation | Definition | Main actions |
| --- | --- | --- |
| Overview | Platform account activity and operational work. | Inspect account totals, pending reports, and configuration status. |
| Users | Account access and trusted role administration. | Search/filter users, invite users, review role changes. |
| Cohorts | Internship assignments linking interns and supervisors. | Create a cohort and review its membership and supervisor. |
| Moderation | Reports about content or conduct. | Inspect a report and record its resolution. |
| Audit log | Recorded administrative actions. | Filter by actor/action/date and inspect an entry. |
| Email & notifications | Branded authentication and security messages. | Preview each template and review delivery setup status. No SMTP secrets appear in the UI. |
| System settings | Organization identity and application defaults. | Maintain organization name, support contact, and scheduling defaults. |
| Notifications | Operational and account alerts. | Filter and mark items read. |
| Settings | The administrator's personal account settings. | Edit own profile and review security/privacy settings. |

## Permissions and integration boundaries

- Intern is the default workspace. Extra roles are read through the authenticated API from a protected database table, never from editable user metadata, URL parameters, or browser storage.
- An administrator role does not grant blanket access to private DTR rows or private group conversations. Supervisor data access must be based on explicit assignments when those APIs are implemented.
- The existing profile read/update operations remain live. Clocking, scheduling, review, messaging, moderation, and administration are interface workflows in this delivery; their production writes remain unavailable until the corresponding transactions, scoped policies, and audit records exist.
- Development previews use clearly labeled fictional data and browser-only state. They do not send email, create real users, change privileges, or write attendance. Preview routes are disabled in production configuration.
- Every visible navigation item resolves to a distinct page. Back/forward and deep links work; unknown or unauthorized pages have explicit states.

## Email definitions

| Template | Purpose |
| --- | --- |
| Confirm signup | Verify an email address before completing profile setup. |
| Invite user | Let an invited person accept an account invitation. |
| Magic link | Supply a one-time email sign-in link for future passwordless use. |
| Change email | Confirm an address-change request. |
| Reset password | Open the verified password-recovery flow. |
| Reauthentication | Supply a code for a sensitive account action. |
| Password changed | Alert the account holder after a password update. |
| Email changed | Alert the account holder after an address update. |
| Phone changed | Alert the account holder after a phone update; prepared for future use. |
| Identity linked / unlinked | Explain when an external sign-in method is added or removed. |
| MFA enrolled / unenrolled | Explain when an additional verification method is added or removed; prepared for future use. |

Supabase renders these templates and Brevo delivers the resulting mail. Preparing phone/MFA templates does not enable those features. Hosted installation and notification enablement must be verified separately from local files.
