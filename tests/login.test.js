import request from 'supertest';
import { describe, expect, it, vi } from 'vitest';
import { createApp } from '../server/app.js';
import { readConfig } from '../server/config.js';

const config = readConfig({ SUPABASE_URL: 'https://example.supabase.co', SUPABASE_PUBLISHABLE_KEY: 'sb_publishable_test', SUPABASE_SECRET_KEY: 'sb_secret_server-test-only', NODE_ENV: 'test' });
const fixture = (result) => {
  const services = { signInWithUsername: vi.fn().mockResolvedValue(result) };
  return { app: createApp(config, { services }), services };
};

describe('username and password login', () => {
  it('normalizes usernames, preserves password bytes, and returns only session tokens after authentication', async () => {
    const { app, services } = fixture({ data: { session: { access_token: 'access', refresh_token: 'refresh', user: { email: 'private@example.invalid' } } }, error: null });
    const response = await request(app).post('/api/auth/login').send({ username: ' MIKA_1 ', password: '  exact password  ' });
    expect(response.status).toBe(200);
    expect(services.signInWithUsername).toHaveBeenCalledWith('mika_1', '  exact password  ');
    expect(response.body).toEqual({ access_token: 'access', refresh_token: 'refresh' });
    expect(response.headers['cache-control']).toBe('no-store');
    expect((await request(app).get('/api/config')).text).not.toContain('sb_secret');
  });
  it.each(['invalid_credentials', 'email_not_confirmed', 'user_banned'])('returns the same error without account details for %s', async (code) => {
    const { app } = fixture({ error: { code, status: 400, message: 'private upstream account detail' } });
    const response = await request(app).post('/api/auth/login').send({ username: 'mika_1', password: 'wrong password' });
    expect(response.status).toBe(401);
    expect(response.body).toEqual({ error: 'The username or password is incorrect. Please try again.' });
  });
  it('validates requests without calling Auth and limits repeated attempts', async () => {
    const { app, services } = fixture({ error: { code: 'invalid_credentials', status: 400 } });
    expect((await request(app).post('/api/auth/login').send({ username: 'bad name', password: 'secret', role: 'administrator' })).status).toBe(401);
    expect(services.signInWithUsername).not.toHaveBeenCalled();
    for (let i = 0; i < 9; i++) await request(app).post('/api/auth/login').send({ username: 'mika_1', password: 'wrong' });
    expect((await request(app).post('/api/auth/login').send({ username: 'mika_1', password: 'wrong' })).status).toBe(429);
    expect(services.signInWithUsername).toHaveBeenCalledTimes(9);
  });
  it('reports incomplete server setup without creating a session', async () => {
    const { app } = fixture({ error: { code: 'username_login_unavailable', status: 503 } });
    const response = await request(app).post('/api/auth/login').send({ username: 'mika_1', password: 'password' });
    expect(response.status).toBe(503);
    expect(response.body.error).toContain('use your email');
    expect(response.body.access_token).toBeUndefined();
  });
});
