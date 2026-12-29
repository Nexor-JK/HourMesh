import { z } from 'zod';

const environmentSchema = z.object({
  SUPABASE_URL: z.url().refine((value) => {
    const url = new URL(value);
    return url.protocol === 'https:' ||
      (url.protocol === 'http:' && ['localhost', '127.0.0.1'].includes(url.hostname));
  }, 'Use HTTPS for hosted Supabase projects.'),
  SUPABASE_PUBLISHABLE_KEY: z.string().startsWith('sb_publishable_'),
  SUPABASE_SECRET_KEY: z.union([z.string().startsWith('sb_secret_'), z.literal('')]).default(''),
  PORT: z.coerce.number().int().min(1).max(65535).default(3000),
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  TRUST_PROXY_HOPS: z.coerce.number().int().min(0).max(5).default(0),
  SUPPORT_EMAIL: z.union([z.email(), z.literal('')]).default(''),
});

export function readConfig(environment = process.env) {
  const result = environmentSchema.safeParse(environment);
  if (!result.success) {
    // Report variable names only: configuration can contain secrets.
    const names = [...new Set(result.error.issues.map((issue) => issue.path[0]))];
    throw new Error(`Invalid environment configuration: ${names.join(', ')}. See .env.example.`);
  }
  return result.data;
}
