# Supabase email templates

Use the HTML files in **`supabase/templates/`**. Their names match the labels in Supabase. Files under `client/public/email-previews/` end in `.preview.html` and intentionally contain nonworking links; never paste those into Supabase.

The project owner confirmed Brevo SMTP is configured. The templates below are prepared locally; hosted installation is being completed manually by the owner. On December 29, the saved signup template was observed with a `#preview-only` link. Replace its entire body with the correct source file before testing signup.

## What to enter

| Supabase template / HTML filename | Subject |
| --- | --- |
| [Confirm sign up.html](<../supabase/templates/Confirm sign up.html>) | Confirm your HourMesh account |
| [Invite user.html](<../supabase/templates/Invite user.html>) | You’re invited to HourMesh |
| [Magic link or OTP.html](<../supabase/templates/Magic link or OTP.html>) | Your HourMesh sign-in link |
| [Change email address.html](<../supabase/templates/Change email address.html>) | Confirm your new HourMesh email |
| [Reset password.html](<../supabase/templates/Reset password.html>) | Reset your HourMesh password |
| [Reauthentication.html](<../supabase/templates/Reauthentication.html>) | Your HourMesh verification code |
| [Password changed.html](<../supabase/templates/Password changed.html>) | Your HourMesh password was changed |
| [Email address changed.html](<../supabase/templates/Email address changed.html>) | Your HourMesh email was changed |
| [Phone number changed.html](<../supabase/templates/Phone number changed.html>) | Your HourMesh phone number was changed |
| [Sign-in method linked.html](<../supabase/templates/Sign-in method linked.html>) | A sign-in method was added to HourMesh |
| [Sign-in method removed.html](<../supabase/templates/Sign-in method removed.html>) | A sign-in method was removed from HourMesh |
| [MFA method added.html](<../supabase/templates/MFA method added.html>) | A verification method was added to HourMesh |
| [MFA method removed.html](<../supabase/templates/MFA method removed.html>) | A verification method was removed from HourMesh |

## Apply each template

1. Open the HourMesh project → **Authentication → Notifications → Emails**. Open the matching template.
2. If the earlier signup draft is still open, discard/cancel that unsaved draft first.
3. Enter the subject from the table.
4. In VS Code, open the matching file in `supabase/templates/`. Press **Ctrl+A**, then **Ctrl+C**.
5. In Supabase, choose **Source** in the Body editor. Click inside the code, press **Ctrl+A**, then **Ctrl+V**. Replace the whole body; do not append it.
6. Check **Preview**: there should be one HourMesh header and one message. Then click **Save changes**. Reopen the template to verify it persisted.

Keep the `{{ ... }}` variables exactly as supplied. They are Supabase placeholders, not text to fill in manually. Confirmation and recovery URLs contain `token_hash` and the correct `type`; the callback verifies them using Supabase Auth. Reauthentication displays `{{ .Token }}` instead of a button.

Security-notification switches control whether messages are sent. Styling all templates does not enable phone login, MFA, passwordless login, invitations, or their UI workflows. Keep future features off until implemented. The SMTP settings and security switches have not been changed by this work.

## Regenerate or synchronize

`shared/email-templates.js` is the canonical content and design. After editing it, run:

```sh
npm run email:build
```

The production build runs this automatically. For a later API-based update, a project-authorized management token can be supplied locally as `SUPABASE_ACCESS_TOKEN`:

```sh
npm run email:sync
npm run email:sync -- --apply
```

The first command verifies access. The second changes only template subjects and contents, then reads them back. It does not change SMTP credentials, redirect URLs, or notification switches. Never paste the management token into chat or commit it.

## Verify delivery

After saving, request a fresh confirmation or reset email using a test account you control. Existing inbox messages will not change when a template is edited. Confirm the message is branded, the link opens the intended local/production origin, and the requested flow completes. Add the exact `/auth/callback` and `/reset-password` origins to Supabase's redirect allowlist as described in [SUPABASE_SETUP.md](SUPABASE_SETUP.md).

Reference: [Supabase email template variables](https://supabase.com/docs/guides/auth/auth-email-templates).
