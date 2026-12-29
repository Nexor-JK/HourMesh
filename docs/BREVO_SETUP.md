# Brevo password-reset email setup

HourMesh uses **Supabase Auth → Brevo SMTP** for authentication email delivery. The existing Forgot password form calls Supabase's `resetPasswordForEmail`; Supabase creates and verifies the one-time link, and Brevo delivers the email. The app then saves the new password through Supabase Auth.

Custom SMTP also delivers signup confirmations and other Supabase authentication emails. There is no separate password database or Brevo API key in the browser. The owner has confirmed **Brevo is configured**; live delivery remains to be tested after the owner applies the branded templates.

## 1. Prepare Brevo

1. Authenticate your sending domain in Brevo and verify the sender address you want HourMesh to use.
2. Open **Settings → SMTP & API → SMTP** in Brevo. Copy the SMTP login and generate an SMTP key for HourMesh if you do not already have one.
3. Keep the SMTP key in your password manager. It is different from a Brevo API key. Enter it directly in Supabase's SMTP password field; do not commit it or put it in client code.

Brevo's [SMTP setup guide](https://help.brevo.com/hc/en-us/articles/7924908994450-Send-transactional-emails-using-Brevo-SMTP) explains domain/sender verification and the SMTP credentials.

## 2. Configure Supabase

Open project `xhixrlwfaozvxofpcibn` in the [Supabase dashboard](https://supabase.com/dashboard/project/xhixrlwfaozvxofpcibn), then **Authentication → Email → SMTP settings** and enable custom SMTP.

| Field | Value |
| --- | --- |
| Sender email | Your verified Brevo sender address |
| Sender name | `HourMesh` |
| Host | `smtp-relay.brevo.com` |
| Port | `587` |
| Username | The exact SMTP login shown by Brevo |
| Password | The Brevo **SMTP key** |

Keep email authentication and email confirmation enabled. Review the email send rate limit for your expected test volume. SMTP settings apply to the hosted Auth service; restarting Express or editing the local `.env` does not configure hosted email delivery. See [Supabase custom SMTP](https://supabase.com/docs/guides/auth/auth-smtp).

## 3. Configure the recovery template and redirects

In Supabase's **Reset password** email template:

- Subject: `Reset your HourMesh password`
- Body: copy [Reset password.html](<../supabase/templates/Reset password.html>).

Keep this template in Supabase, where `{{ .TokenHash }}` and `{{ .RedirectTo }}` are rendered. Brevo is the delivery service. Use [Confirm sign up.html](<../supabase/templates/Confirm sign up.html>) for **Confirm sign up** too. All 13 subjects and copying steps are in [EMAIL_TEMPLATES.md](EMAIL_TEMPLATES.md).

In **Authentication → URL Configuration**, add the exact reset URLs you use:

```text
http://localhost:5173/reset-password
http://127.0.0.1:5173/reset-password
http://localhost:3000/reset-password
http://127.0.0.1:3000/reset-password
```

Keep the matching `/auth/callback` entries from [SUPABASE_SETUP.md](SUPABASE_SETUP.md). Add your production HTTPS origin and its two callback paths when deployed. The recovery template supports opening the email in another browser; the app verifies its token hash and immediately removes it from the address bar.

## 4. Verify delivery

Use an email/password test account you control. Open `/forgot-password`, request a reset once, and check **Brevo → Transactional → Logs** and the recipient's inbox/spam folder. Open the link, save a new password, sign out, and verify that the new password works and the previous one fails. Confirm that an already-used or expired link is rejected.

Google/GitHub sign-in does not require a separate HourMesh password. Password recovery is for the HourMesh email/password credential; it does not change a Google or GitHub password.

The app's generic reset-request confirmation deliberately does not reveal whether an address has an account. That screen alone does not prove delivery. If a request fails, check Supabase Auth logs and Brevo transactional logs for sender verification, SMTP authentication, delivery, or rate-limit failures. No real reset email has been sent by the automated checks.
