import { emailTemplates, renderEmail } from '../shared/email-templates.js';

// Only email subject/content fields are patched. SMTP credentials and Auth policy are untouched.
const projectRef = 'xhixrlwfaozvxofpcibn';
const token = process.env.SUPABASE_ACCESS_TOKEN;
if (!token) {
  console.error('Set SUPABASE_ACCESS_TOKEN locally to a Supabase management token with access to HourMesh. Never commit it. See docs/EMAIL_TEMPLATES.md.');
  process.exitCode = 1;
} else {
  const payload = {};
  for (const template of emailTemplates) {
    const suffix = template.key + (template.kind === 'notification' ? '_notification' : '');
    payload[`mailer_subjects_${suffix}`] = template.subject;
    payload[`mailer_templates_${suffix}_content`] = renderEmail(template);
  }
  const url = `https://api.supabase.com/v1/projects/${projectRef}/config/auth`;
  const headers = { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' };
  try {
    const current = await fetch(url, { headers, signal: AbortSignal.timeout(15000) });
    if (!current.ok) throw new Error(`Project access failed (HTTP ${current.status}). Use an account authorized for HourMesh.`);
    if (!process.argv.includes('--apply')) {
      console.info(`Access verified. Ready to update ${emailTemplates.length} templates in ${projectRef}. Run with --apply to save.`);
    } else {
      const saved = await fetch(url, { method: 'PATCH', headers, body: JSON.stringify(payload), signal: AbortSignal.timeout(15000) });
      if (!saved.ok) throw new Error(`Template update failed (HTTP ${saved.status}). Check project permissions and custom SMTP status.`);
      const verified = await fetch(url, { headers, signal: AbortSignal.timeout(15000) });
      if (!verified.ok) throw new Error('Templates were submitted, but verification failed. Review the dashboard before retrying.');
      const result = await verified.json();
      if (!Object.entries(payload).every(([key, value]) => result[key] === value)) throw new Error('Saved templates differ from the prepared content. Review the dashboard.');
      console.info(`Verified all ${emailTemplates.length} hosted HourMesh templates. SMTP settings and notification switches were preserved.`);
    }
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  }
}
