import { Router } from 'express';
import { rateLimit } from 'express-rate-limit';
import { z } from 'zod';

const loginInput = z.strictObject({
  username: z.string().trim().toLowerCase().regex(/^[a-z][a-z0-9_]{2,23}$/),
  password: z.string().min(1).max(128),
});
const invalidLogin = { error: 'The username or password is incorrect. Please try again.' };

export function loginRoutes(services) {
  const router = Router();
  router.post('/login', rateLimit({
    windowMs: 15 * 60_000, limit: 10, standardHeaders: 'draft-8', legacyHeaders: false,
    message: { error: 'Too many login attempts. Please wait 15 minutes and try again.' },
  }), async (req, res) => {
    const parsed = loginInput.safeParse(req.body);
    if (!parsed.success) return res.status(401).json(invalidLogin);
    try {
      const { data, error } = await services.signInWithUsername(parsed.data.username, parsed.data.password);
      if (error?.code === 'username_login_unavailable') return res.status(503).json({ error: 'Username login is not ready yet. Please use your email address for now.' });
      if (error?.status === 429) return res.status(429).json({ error: 'Too many login attempts. Please wait and try again.' });
      if (error && (!error.status || error.status >= 500)) return res.status(503).json({ error: 'Login is temporarily unavailable. Please try again shortly.' });
      if (error || !data?.session?.access_token || !data.session.refresh_token) return res.status(401).json(invalidLogin);
      return res.json({ access_token: data.session.access_token, refresh_token: data.session.refresh_token });
    } catch {
      return res.status(503).json({ error: 'Login is temporarily unavailable. Please try again shortly.' });
    }
  });
  return router;
}
