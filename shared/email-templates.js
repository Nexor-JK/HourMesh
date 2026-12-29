const callback = (type, path = 'auth/callback') => `{{ if .RedirectTo }}{{ .RedirectTo }}{{ else }}{{ .SiteURL }}/${path}{{ end }}?token_hash={{ .TokenHash }}&amp;type=${type}`;

export const emailTemplates = [
  { key: 'confirmation', kind: 'authentication', title: 'Confirm sign up', subject: 'Confirm your HourMesh account', heading: 'Your hours start here.', description: 'Verify an email address before profile setup.', body: 'Confirm your email address to continue to HourMesh. Then choose your username and finish your profile.', action: 'Confirm my email', url: callback('email'), note: 'If you did not start creating an account, you can ignore this email.' },
  { key: 'invite', kind: 'authentication', title: 'Invite user', subject: 'You’re invited to HourMesh', heading: 'A place for your next chapter.', description: 'Accept an invitation to create an account.', body: 'You have been invited to join HourMesh. Accept the invitation to set up your account and connect with your internship workspace.', action: 'Accept invitation', url: callback('invite'), note: 'Accepting an invitation does not give you administrator access. Your workspace access is assigned separately.' },
  { key: 'magic_link', kind: 'authentication', title: 'Magic link or OTP', subject: 'Your HourMesh sign-in link', heading: 'Welcome back.', description: 'A one-time link for email sign-in.', body: 'Use the link below to sign in to HourMesh. This link is for you and can be used only once.', action: 'Sign in to HourMesh', url: callback('email'), note: 'If you did not request this link, ignore this email. Never forward your sign-in link.' },
  { key: 'email_change', kind: 'authentication', title: 'Change email address', subject: 'Confirm your new HourMesh email', heading: 'Keep your account connected.', description: 'Confirm a requested email-address change.', body: 'A request was made to update the email address for your HourMesh account. Confirm this request using the button below.', details: [['Requested address', '{{ .NewEmail | html }}']], action: 'Confirm email change', url: callback('email_change'), note: 'If you did not request this change, do not confirm it. Open HourMesh directly and contact your coordinator.' },
  { key: 'recovery', kind: 'authentication', title: 'Reset password', subject: 'Reset your HourMesh password', heading: 'Let’s get you back in.', description: 'Open the secure password-recovery flow.', body: 'We received a request to reset your HourMesh password. Use the link below to choose a new password for your account.', action: 'Choose a new password', url: callback('recovery', 'reset-password'), note: 'If you did not request a reset, you can ignore this email. Your password will stay the same.' },
  { key: 'reauthentication', kind: 'authentication', title: 'Reauthentication', subject: 'Your HourMesh verification code', heading: 'One quick check.', description: 'Verify identity before a sensitive account action.', body: 'Enter this verification code in HourMesh to continue with the account change you requested.', code: '{{ .Token }}', note: 'Keep this code private. If you did not request an account change, ignore this email.' },
  { key: 'password_changed', kind: 'notification', title: 'Password changed', subject: 'Your HourMesh password was changed', heading: 'Your password has changed.', description: 'An alert after an account password update.', body: 'The password for your HourMesh account was updated. If you made this change, your new password is ready to use.', action: 'Review my account', url: '{{ .SiteURL }}/account' },
  { key: 'email_changed', kind: 'notification', title: 'Email address changed', subject: 'Your HourMesh email was changed', heading: 'Your email has changed.', description: 'An alert after an email-address update.', body: 'The email address linked to your HourMesh account has been updated.', details: [['Previous address', '{{ .OldEmail | html }}'], ['Current address', '{{ .Email | html }}']], action: 'Review my account', url: '{{ .SiteURL }}/account' },
  { key: 'phone_changed', kind: 'notification', title: 'Phone number changed', subject: 'Your HourMesh phone number was changed', heading: 'Your phone number has changed.', description: 'An alert after a phone update; prepared for future use.', body: 'The phone number linked to your HourMesh account has been updated.', details: [['Previous number', '{{ .OldPhone | html }}'], ['Current number', '{{ .Phone | html }}']], action: 'Review my account', url: '{{ .SiteURL }}/account', future: true },
  { key: 'identity_linked', kind: 'notification', title: 'Sign-in method linked', subject: 'A sign-in method was added to HourMesh', heading: 'Another way to sign in.', description: 'An alert when an external sign-in method is linked.', body: 'A new sign-in method was connected to your HourMesh account.', details: [['Connected provider', '{{ .Provider | html }}']], action: 'Review my account', url: '{{ .SiteURL }}/account' },
  { key: 'identity_unlinked', kind: 'notification', title: 'Sign-in method removed', subject: 'A sign-in method was removed from HourMesh', heading: 'A sign-in method was removed.', description: 'An alert when an external sign-in method is unlinked.', body: 'A sign-in method was disconnected from your HourMesh account. You can continue with any remaining sign-in methods.', details: [['Removed provider', '{{ .Provider | html }}']], action: 'Review my account', url: '{{ .SiteURL }}/account' },
  { key: 'mfa_factor_enrolled', kind: 'notification', title: 'MFA method added', subject: 'A verification method was added to HourMesh', heading: 'An extra layer of protection.', description: 'An alert when an MFA method is enrolled; prepared for future use.', body: 'An additional verification method was added to your HourMesh account.', details: [['Verification method', '{{ .FactorType | html }}']], action: 'Review my account', url: '{{ .SiteURL }}/account', future: true },
  { key: 'mfa_factor_unenrolled', kind: 'notification', title: 'MFA method removed', subject: 'A verification method was removed from HourMesh', heading: 'A verification method was removed.', description: 'An alert when an MFA method is removed; prepared for future use.', body: 'An additional verification method was removed from your HourMesh account.', details: [['Verification method', '{{ .FactorType | html }}']], action: 'Review my account', url: '{{ .SiteURL }}/account', future: true },
];

export function templateFilename(template) {
  return `${template.title}.html`;
}

export function previewFilename(template) {
  return `${template.title}.preview.html`;
}

export function renderEmail(template) {
  const security = template.kind === 'notification';
  const note = template.note || 'If you do not recognize this change, open HourMesh directly and contact your internship coordinator. For an email/password account, request a password reset from the login page.';
  return `<!doctype html>
<html lang="en"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="color-scheme" content="light"><title>${template.subject}</title></head>
<body style="margin:0;padding:0;background-color:#e7ecdf;color:#243c32;font-family:'Segoe UI',Arial,sans-serif;">
<div style="display:none;max-height:0;overflow:hidden;opacity:0;">${template.description}</div>
<table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background-color:#e7ecdf;"><tr><td align="center" style="padding:40px 16px;">
<table role="presentation" width="600" cellspacing="0" cellpadding="0" style="width:100%;max-width:600px;border:1px solid #d4ddc8;border-radius:16px;overflow:hidden;background-color:#fbfaf5;">
<tr><td style="padding:28px 36px;background-color:#183e36;color:#fbfaf5;"><span style="font-size:25px;font-weight:700;letter-spacing:-1px;">HourMesh<span style="color:#d9e6a8;">.</span></span><p style="margin:6px 0 0;color:#d9e6a8;font-size:12px;">Your time. Your people.</p></td></tr>
<tr><td style="padding:36px;"><p style="margin:0 0 14px;font-size:11px;letter-spacing:2px;font-weight:700;color:#526747;">${security ? 'ACCOUNT SECURITY' : 'YOUR HOURMESH ACCOUNT'}</p>
<h1 style="margin:0 0 20px;font-size:30px;line-height:1.2;letter-spacing:-1px;font-weight:600;color:#183e36;">${template.heading}</h1>
<p style="margin:0 0 24px;font-size:16px;line-height:1.7;color:#46594a;">${template.body}</p>
${template.details ? `<table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="margin-bottom:24px;background-color:#eef2e5;border-radius:8px;">${template.details.map(([label, value]) => `<tr><td style="padding:12px 16px;font-size:12px;color:#526747;width:38%;">${label}</td><td style="padding:12px 16px;font-size:14px;word-break:break-word;color:#183e36;">${value}</td></tr>`).join('')}</table>` : ''}
${template.code ? `<p style="margin:8px 0 28px;padding:20px;background-color:#eef2e5;border:1px solid #dfe3d6;border-radius:8px;text-align:center;font-size:30px;letter-spacing:8px;font-family:monospace;color:#183e36;">${template.code}</p>` : ''}
${template.action ? `<table role="presentation" cellspacing="0" cellpadding="0" style="margin:0 0 28px;"><tr><td style="border-radius:7px;background-color:#183e36;"><a href="${template.url}" style="display:inline-block;padding:15px 24px;border:1px solid #183e36;border-radius:7px;font-size:14px;line-height:1.5;font-weight:600;color:#fbfaf5;text-decoration:none;">${template.action} &rarr;</a></td></tr></table>` : ''}
<p style="margin:0;padding-top:22px;border-top:1px solid #dfe3d6;font-size:13px;line-height:1.7;color:#5b6957;">${note}</p></td></tr>
<tr><td style="padding:20px 36px;background-color:#f0f3e8;border-top:1px solid #dfe3d6;font-size:12px;line-height:1.7;color:#5b6957;">HourMesh &nbsp;&middot;&nbsp; ${security ? 'Account security notification' : 'Account authentication'}<br>This message concerns your account. Keep sign-in links and verification codes private.</td></tr>
</table><p style="margin:20px 0 0;font-size:11px;color:#526747;">A little more connected.</p></td></tr></table></body></html>
`;
}

export function emailPreview(template) {
  return renderEmail(template)
    .replace(/href="[^"]*"/g, 'href="#preview-only"')
    .replace(/{{\s*\.Token\s*}}/g, '482916')
    .replace(/{{\s*\.NewEmail\s*\|\s*html\s*}}/g, 'mika.santos@example.invalid')
    .replace(/{{\s*\.OldEmail\s*\|\s*html\s*}}/g, 'mika.previous@example.invalid')
    .replace(/{{\s*\.Email\s*\|\s*html\s*}}/g, 'mika.santos@example.invalid')
    .replace(/{{\s*\.OldPhone\s*\|\s*html\s*}}/g, 'Previous verified number')
    .replace(/{{\s*\.Phone\s*\|\s*html\s*}}/g, 'New verified number')
    .replace(/{{\s*\.Provider\s*\|\s*html\s*}}/g, 'GitHub')
    .replace(/{{\s*\.FactorType\s*\|\s*html\s*}}/g, 'Authenticator app');
}
