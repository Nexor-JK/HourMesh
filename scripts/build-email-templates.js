import { mkdir, writeFile } from 'node:fs/promises';
import { emailTemplates, renderEmail, emailPreview, templateFilename, previewFilename } from '../shared/email-templates.js';

const target = new URL('../supabase/templates/', import.meta.url);
const previews = new URL('../client/public/email-previews/', import.meta.url);
await mkdir(target, { recursive: true });
await mkdir(previews, { recursive: true });
for (const template of emailTemplates) {
  const filename = templateFilename(template);
  await writeFile(new URL(filename, target), renderEmail(template));
  await writeFile(new URL(previewFilename(template), previews), emailPreview(template));
}
console.info(`Built ${emailTemplates.length} HourMesh email templates and safe previews.`);
