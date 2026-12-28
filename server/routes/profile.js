import { Router } from 'express';
import { z } from 'zod';

const timezone = z.string().min(1).max(100).refine((value) => {
  try {
    new Intl.DateTimeFormat('en', { timeZone: value }).format();
    return true;
  } catch {
    return false;
  }
}, 'Choose a valid time zone.');

const profileFields = {
  displayName: z.string().trim().min(1).max(60),
  timeZone: timezone,
};

const onboardingSchema = z.strictObject({
  ...profileFields,
  username: z.string().trim().toLowerCase().regex(/^[a-z][a-z0-9_]{2,23}$/),
  acceptPrivacy: z.literal(true),
});

const updateSchema = z.strictObject(profileFields);

function databaseError(res, error) {
  if (['PGRST205', 'PGRST202', '42P01', '42883'].includes(error.code)) {
    return res.status(503).json({
      code: 'PROFILE_SETUP_REQUIRED',
      error: 'Account setup is not ready yet. Please contact the app owner.',
    });
  }
  if (error.code === '23505') return res.status(409).json({ error: 'That username is already taken. Try another.' });
  if (['22023', '23514', '23502', '22001'].includes(error.code)) {
    return res.status(400).json({ error: 'Please check your profile details and privacy acknowledgment.' });
  }
  if (['42501', 'PGRST301', 'PGRST303'].includes(error.code)) {
    return res.status(403).json({ error: 'You do not have permission to do that.' });
  }
  if (error.code === 'P0002') return res.status(404).json({ error: 'Finish setting up your profile first.' });
  // Do not expose SQL, table names, tokens, or database internals.
  return res.status(503).json({ error: 'Your profile could not be loaded or saved. Please try again shortly.' });
}

export function profileRoutes() {
  const router = Router();

  router.get('/', async (req, res) => {
    const { data, error } = await req.database.from('profiles')
      .select('id, username, display_name, time_zone, privacy_accepted_at, privacy_version, created_at, updated_at')
      .eq('id', req.user.id).maybeSingle();
    if (error) return databaseError(res, error);
    return res.json({ profile: data });
  });

  router.post('/', async (req, res) => {
    const parsed = onboardingSchema.safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ error: 'Choose a valid username, name, time zone, and acknowledge the privacy notice.' });
    const { data, error } = await req.database.rpc('onboard_profile', {
      p_username: parsed.data.username,
      p_display_name: parsed.data.displayName,
      p_time_zone: parsed.data.timeZone,
      p_accept_privacy: parsed.data.acceptPrivacy,
    });
    if (error) return databaseError(res, error);
    return res.status(200).json({ profile: data });
  });

  router.patch('/', async (req, res) => {
    const parsed = updateSchema.safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ error: 'Enter a display name and a valid time zone.' });
    const { data, error } = await req.database.rpc('update_my_profile', {
      p_display_name: parsed.data.displayName,
      p_time_zone: parsed.data.timeZone,
    });
    if (error) return databaseError(res, error);
    return res.json({ profile: data });
  });

  return router;
}
