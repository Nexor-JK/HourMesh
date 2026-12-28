import request from 'supertest';
import { afterEach, describe, it, expect, vi } from 'vitest';
import { createApp } from '../server/app.js';
import { readConfig } from '../server/config.js';
import { fileURLToPath } from 'node:url';

const userId = '10000000-0000-4000-8000-000000000001';
const config = readConfig({
  SUPABASE_URL: 'https://example.supabase.co',
  SUPABASE_PUBLISHABLE_KEY: 'sb_publishable_test-only',
  NODE_ENV: 'test',
});

function setup({ user = { id: userId }, authError = null, databaseError = null, profile = null } = {}) {
  const maybeSingle = vi.fn().mockResolvedValue({ data: profile, error: databaseError });
  const eq = vi.fn().mockReturnValue({ maybeSingle });
  const select = vi.fn().mockReturnValue({ eq });
  const database = {
    from: vi.fn().mockReturnValue({ select }),
    rpc: vi.fn().mockResolvedValue({ data: profile, error: databaseError }),
  };
  const services = {
    verifyUser: vi.fn().mockResolvedValue({ data: { user }, error: authError }),
    forUser: vi.fn().mockReturnValue(database),
  };
  return { app: createApp(config, { services }), services, database, eq };
}

const validProfile = { username: '  ALICE_1  ', displayName: '  Alice  ', timeZone: 'Asia/Manila', acceptPrivacy: true };

afterEach(() => vi.restoreAllMocks());

describe('authentication and account API', () => {
  it.each([undefined, 'Basic secret', 'Bearer', 'Bearer one two'])('rejects missing or malformed authorization (%s)', async (authorization) => {
    const { app, services } = setup();
    const call = request(app).get('/api/profile');
    if (authorization) call.set('Authorization', authorization);
    const response = await call;
    expect(response.status).toBe(401);
    expect(services.verifyUser).not.toHaveBeenCalled();
    expect(response.headers['cache-control']).toBe('no-store');
  });

  it.each([{ user: null }, { user: { id: userId, is_anonymous: true } }, { authError: { status: 401 } }, { authError: { status: 403, code: 'bad_jwt' } }])('rejects invalid and anonymous sessions', async (options) => {
    const { app, services } = setup(options);
    const response = await request(app).get('/api/profile').auth('test-token', { type: 'bearer' });
    expect(response.status).toBe(401);
    expect(services.forUser).not.toHaveBeenCalled();
  });

  it('verifies the token and uses the verified user identity for RLS queries', async () => {
    const { app, services, eq } = setup({ profile: { id: userId, username: 'alice' } });
    const response = await request(app).get('/api/profile?id=someone-else').auth('verified-token', { type: 'bearer' });
    expect(response.status).toBe(200);
    expect(services.verifyUser).toHaveBeenCalledWith('verified-token');
    expect(services.forUser).toHaveBeenCalledWith('verified-token');
    expect(eq).toHaveBeenCalledWith('id', userId);
    expect(response.headers['cache-control']).toBe('no-store');
  });

  it('distinguishes an Auth outage from an invalid session', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    const { app } = setup({ authError: { status: 503 } });
    expect((await request(app).get('/api/profile').auth('token', { type: 'bearer' })).status).toBe(503);
  });

  it('reports a connection failure without leaking credentials or upstream messages', async () => {
    const log = vi.spyOn(console, 'error').mockImplementation(() => {});
    const { app, services } = setup({ authError: { name: 'AuthRetryableFetchError', status: 0, message: 'private upstream details' } });
    const response = await request(app).get('/api/profile').auth('private-user-token', { type: 'bearer' });
    expect(response.status).toBe(503);
    expect(services.forUser).not.toHaveBeenCalled();
    expect(log).toHaveBeenCalled();
    expect(JSON.stringify(log.mock.calls) + response.text).not.toMatch(/private-user-token|private upstream details/);
  });

  it.each(['PGRST205', 'PGRST202', '42P01', '42883'])('identifies incomplete schema setup (%s) without exposing database internals', async (code) => {
    const { app } = setup({ databaseError: { code, message: 'private schema details' } });
    const response = await request(app).get('/api/profile').auth('token', { type: 'bearer' });
    expect(response.status).toBe(503);
    expect(response.body.code).toBe('PROFILE_SETUP_REQUIRED');
    expect(response.text).not.toContain('private schema details');
  });

  it('creates profiles through the RPC, without accepting a caller-selected ID', async () => {
    const { app, database } = setup();
    const response = await request(app).post('/api/profile').auth('token', { type: 'bearer' }).send(validProfile);
    expect(response.status).toBe(200);
    expect(database.rpc).toHaveBeenCalledWith('onboard_profile', {
      p_username: 'alice_1', p_display_name: 'Alice', p_time_zone: 'Asia/Manila', p_accept_privacy: true,
    });
  });

  it.each([
    { ...validProfile, id: 'someone-else' },
    { ...validProfile, acceptPrivacy: false },
    { ...validProfile, username: '<script>' },
    { ...validProfile, timeZone: 'not/a/timezone' },
    { ...validProfile, displayName: '   ' },
  ])('rejects invalid onboarding data before calling SQL', async (body) => {
    const { app, database } = setup();
    const response = await request(app).post('/api/profile').auth('token', { type: 'bearer' }).send(body);
    expect(response.status).toBe(400);
    expect(database.rpc).not.toHaveBeenCalled();
  });

  it('reports username conflicts without leaking SQL errors', async () => {
    const { app } = setup({ databaseError: { code: '23505', message: 'private SQL details' } });
    const response = await request(app).post('/api/profile').auth('token', { type: 'bearer' }).send(validProfile);
    expect(response.status).toBe(409);
    expect(response.text).not.toContain('private SQL');
  });

  it('does not let profile updates rewrite identity or privacy consent', async () => {
    const { app, database } = setup();
    const response = await request(app).patch('/api/profile').auth('token', { type: 'bearer' })
      .send({ displayName: 'Alice', timeZone: 'UTC', privacy_accepted_at: '2000-01-01' });
    expect(response.status).toBe(400);
    expect(database.rpc).not.toHaveBeenCalled();
  });

  it('saves display name and time zone through the owner-only update RPC', async () => {
    const { app, database } = setup({ profile: { id: userId, display_name: 'Updated' } });
    const response = await request(app).patch('/api/profile').auth('token', { type: 'bearer' })
      .send({ displayName: 'Updated', timeZone: 'UTC' });
    expect(response.status).toBe(200);
    expect(database.rpc).toHaveBeenCalledWith('update_my_profile', { p_display_name: 'Updated', p_time_zone: 'UTC' });
  });
});

describe('HTTP and configuration boundaries', () => {
  it.each(['/login', '/signup', '/create-account', '/account', '/verify-email', '/forgot-password', '/reset-password', '/auth/callback'])('serves refreshes on the %s browser route', async (path) => {
    const app = createApp(config, { services: {}, distPath: fileURLToPath(new URL('../client', import.meta.url)) });
    const response = await request(app).get(path);
    expect(response.status).toBe(200);
    expect(response.headers['content-type']).toContain('text/html');
    expect(response.headers['cache-control']).toBe('no-store');
  });

  it('exposes only allowlisted public config and sets security headers', async () => {
    const { app } = setup();
    const response = await request(app).get('/api/config');
    expect(response.status).toBe(200);
    expect(Object.keys(response.body).sort()).toEqual(['previewEnabled', 'privacyVersion', 'supabasePublishableKey', 'supabaseUrl', 'supportEmail']);
    expect(response.headers['x-content-type-options']).toBe('nosniff');
    expect(response.headers['content-security-policy']).toContain("script-src 'self'");
    expect(response.headers['x-powered-by']).toBeUndefined();
    expect(response.headers['cache-control']).toBe('no-store');
  });

  it('rejects privileged keys as public configuration', () => {
    expect(() => readConfig({ ...config, SUPABASE_PUBLISHABLE_KEY: 'sb_secret_private' })).toThrow('SUPABASE_PUBLISHABLE_KEY');
  });

  it('rejects malformed JSON and keeps unknown API routes out of the SPA', async () => {
    const { app } = setup();
    const malformed = await request(app).post('/api/profile').set('Content-Type', 'application/json').send('{');
    expect(malformed.status).toBe(400);
    const missing = await request(app).get('/api/groups');
    expect(missing.status).toBe(404);
    expect(missing.headers['content-type']).toContain('application/json');
  });

  it('limits oversized requests', async () => {
    const { app } = setup();
    const response = await request(app).post('/api/profile').send({ text: 'x'.repeat(20_000) });
    expect(response.status).toBe(413);
  });
});
