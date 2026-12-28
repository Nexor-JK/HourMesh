import { Router } from 'express';
import { workspaces } from '../../shared/navigation.js';

export function workspaceRoutes() {
  const router = Router();
  router.get(['/', '/:role'], async (req, res) => {
    const requested = req.params.role || 'intern';
    if (!Object.hasOwn(workspaces, requested)) return res.status(404).json({ error: 'This workspace does not exist.' });
    const { data, error } = await req.database.from('workspace_roles').select('role').eq('user_id', req.user.id);
    const rolesPending = ['42P01', 'PGRST205'].includes(error?.code);
    if (error && !rolesPending) return res.status(503).json({ error: 'Your workspace access could not be verified. Please try again.' });
    const roles = ['intern', ...new Set((data || []).map((row) => row.role).filter((role) => role === 'supervisor' || role === 'administrator'))];
    if (!roles.includes(requested)) return res.status(403).json({ error: 'This workspace is not assigned to your account.' });
    return res.json({ roles, role: requested, rolesConfigured: !rolesPending, enabledModules: ['profile'] });
  });
  return router;
}
