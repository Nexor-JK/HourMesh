import express from 'express';
import helmet from 'helmet';
import { rateLimit } from 'express-rate-limit';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { requireAuth } from './middleware/auth.js';
import { profileRoutes } from './routes/profile.js';
import { createSupabaseServices } from './services/supabase.js';

const defaultDist = fileURLToPath(new URL('../dist', import.meta.url));

export function createApp(config, { services = createSupabaseServices(config), distPath = defaultDist } = {}) {
  const app = express();
  const supabaseOrigin = new URL(config.SUPABASE_URL).origin;
  app.disable('x-powered-by');
  app.set('trust proxy', config.TRUST_PROXY_HOPS);
  app.use(helmet({
    contentSecurityPolicy: { directives: {
      defaultSrc: ["'self'"],
      scriptSrc: ["'self'"],
      styleSrc: ["'self'"],
      imgSrc: ["'self'", 'data:'],
      connectSrc: ["'self'", supabaseOrigin],
      fontSrc: ["'self'"],
      objectSrc: ["'none'"],
      frameAncestors: ["'none'"],
      formAction: ["'self'"],
      upgradeInsecureRequests: config.NODE_ENV === 'production' ? [] : null,
    } },
    strictTransportSecurity: config.NODE_ENV === 'production' ? undefined : false,
    referrerPolicy: { policy: 'no-referrer' },
  }));

  app.use('/api', (_req, res, next) => {
    res.set('Cache-Control', 'no-store');
    return next();
  });
  app.get('/api/health', (_req, res) => res.json({ status: 'ok', service: 'hourmesh' }));
  app.use('/api', rateLimit({
    windowMs: 60_000, limit: 120, standardHeaders: 'draft-8', legacyHeaders: false,
    message: { error: 'Too many requests. Please wait a minute and try again.' },
  }));
  app.use('/api', express.json({ limit: '16kb' }));

  app.get('/api/config', (_req, res) => res.json({
    supabaseUrl: config.SUPABASE_URL,
    supabasePublishableKey: config.SUPABASE_PUBLISHABLE_KEY,
    supportEmail: config.SUPPORT_EMAIL,
    privacyVersion: '2026-12-28',
  }));

  app.use('/api/profile', requireAuth(services), profileRoutes());
  app.use('/api', (_req, res) => res.status(404).json({ error: 'This API route does not exist.' }));

  app.use(express.static(distPath, { index: false, dotfiles: 'deny' }));
  // Explicit browser routes prevent missing assets and API typos returning HTML.
  app.get(['/', '/login', '/signup', '/create-account', '/account', '/verify-email', '/forgot-password', '/reset-password', '/auth/callback', '/privacy'], (_req, res, next) => {
    res.set('Cache-Control', 'no-store');
    res.sendFile(path.join(distPath, 'index.html'), (error) => {
      if (error && !res.headersSent) {
        if (error.code === 'ENOENT') return res.status(503).type('text').send('Run npm run build, or open the Vite development URL on port 5173.');
        next(error);
      }
    });
  });
  app.use((_req, res) => res.status(404).type('text').send('Page not found.'));
  app.use((error, _req, res, _next) => {
    if (error.type === 'entity.too.large') return res.status(413).json({ error: 'The request is too large.' });
    if (error.type === 'entity.parse.failed') return res.status(400).json({ error: 'Send a valid JSON request.' });
    return res.status(500).json({ error: 'Something went wrong. Please try again.' });
  });
  return app;
}
