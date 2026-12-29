import request from 'supertest';
import { describe, expect, it, vi } from 'vitest';
import { fileURLToPath } from 'node:url';
import { readFile } from 'node:fs/promises';
import { createApp } from '../server/app.js';
import { readConfig } from '../server/config.js';
import { workspaceRoutes, previewRoutes } from '../shared/navigation.js';
import { emailTemplates, renderEmail, emailPreview, templateFilename } from '../shared/email-templates.js';
import { initialPreview, reportRecords } from '../client/src/workspace/data.js';

const config = readConfig({ SUPABASE_URL: 'https://example.supabase.co', SUPABASE_PUBLISHABLE_KEY: 'sb_publishable_test', NODE_ENV: 'test' });
const userId = '10000000-0000-4000-8000-000000000001';
function setup({ roles = [], error = null, environment = 'test' } = {}) {
  const eq = vi.fn().mockResolvedValue({ data: roles.map((role) => ({ role })), error });
  const database = { from: vi.fn().mockReturnValue({ select: () => ({ eq }) }) };
  const services = {
    verifyUser: vi.fn().mockResolvedValue({ data: { user: { id: userId, user_metadata: { role: 'administrator' } } }, error: null }),
    forUser: vi.fn().mockReturnValue(database),
  };
  return { app: createApp({ ...config, NODE_ENV: environment }, { services, distPath: fileURLToPath(new URL('../client', import.meta.url)) }), services, database, eq };
}

describe('trusted workspace permissions', () => {
  it('rejects unauthenticated workspace reads', async () => {
    const { app, services } = setup();
    expect((await request(app).get('/api/workspace/administrator')).status).toBe(401);
    expect(services.forUser).not.toHaveBeenCalled();
  });
  it('ignores editable metadata and caller-selected identities', async () => {
    const { app, eq, services } = setup();
    expect((await request(app).get('/api/workspace/administrator?user_id=other').auth('verified', { type: 'bearer' })).status).toBe(403);
    expect(eq).toHaveBeenCalledWith('user_id', userId);
    expect(services.forUser).toHaveBeenCalledWith('verified');
  });
  it('keeps supervisory and platform access separate', async () => {
    const { app } = setup({ roles: ['supervisor'] });
    const result = await request(app).get('/api/workspace/supervisor').auth('verified', { type: 'bearer' });
    expect(result.status).toBe(200);
    expect(result.body.roles).toEqual(['intern', 'supervisor']);
    expect(result.body.enabledModules).toEqual(['profile']);
    expect((await request(app).get('/api/workspace/administrator').auth('verified', { type: 'bearer' })).status).toBe(403);
  });
  it('defaults to intern while the role migration is pending, and fails closed on outages', async () => {
    const { app } = setup({ error: { code: 'PGRST205' } });
    const intern = await request(app).get('/api/workspace').auth('verified', { type: 'bearer' });
    expect(intern.body).toMatchObject({ roles: ['intern'], rolesConfigured: false });
    expect((await request(app).get('/api/workspace/administrator').auth('verified', { type: 'bearer' })).status).toBe(403);
    const broken = setup({ error: { code: 'unknown', message: 'private database details' } });
    const response = await request(broken.app).get('/api/workspace').auth('verified', { type: 'bearer' });
    expect(response.status).toBe(503);
    expect(response.text).not.toContain('private database details');
  });
  it('serves every workspace deep link and keeps unknown routes out of the SPA', async () => {
    const { app } = setup();
    for (const path of [...workspaceRoutes, ...previewRoutes]) expect((await request(app).get(path)).status, path).toBe(200);
    expect((await request(app).get('/admin/nonexistent')).status).toBe(404);
  });
  it('disables design-preview routes in production', async () => {
    const { app } = setup({ environment: 'production' });
    expect((await request(app).get('/preview/intern/overview')).status).toBe(404);
    expect((await request(app).get('/api/config')).body.previewEnabled).toBe(false);
  });
});

describe('email artifacts and reporting', () => {
  it('keeps generated templates reproducible and previews free of live authentication links', async () => {
    expect(emailTemplates).toHaveLength(13);
    for (const template of emailTemplates) {
      expect(await readFile(new URL(`../supabase/templates/${templateFilename(template)}`, import.meta.url), 'utf8')).toBe(renderEmail(template));
      expect(renderEmail(template)).not.toContain('#preview-only');
      if (template.kind === 'authentication' && template.action) expect(template.url).toMatch(/token_hash={{ \.TokenHash }}&amp;type=/);
      const preview = emailPreview(template);
      expect(preview).not.toMatch(/{{|<script|token_hash|access_token|href="https?:/);
      expect(preview).toContain('#183e36');
    }
  });
  it('uses the requested reporting period for the available sample records', () => {
    const state = initialPreview();
    expect(reportRecords(state, 'This week', true).map((record) => record.date)).toEqual(['2026-12-28']);
    expect(reportRecords(state, 'This month', true)).toHaveLength(5);
    expect(reportRecords({ records: [] }, 'All records', false)).toEqual([]);
  });
});
