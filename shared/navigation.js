const item = (id, label, icon, description) => ({ id, label, icon, description });
const shared = [item('notifications', 'Notifications', 'bell', 'Updates that need your attention.'), item('settings', 'Settings', 'gear', 'Make HourMesh feel like your own.')];

export const workspaces = {
  intern: { label: 'Intern workspace', short: 'Intern', base: '/app', description: 'Your time, thoughtfully organized.', items: [
    item('overview', 'Overview', 'overview', 'A little clarity for the day ahead.'),
    item('time-record', 'My time record', 'clock', 'Every hour, in one place.'),
    item('schedule', 'Schedule', 'calendar', 'A clear view of your week.'),
    item('requests', 'Requests', 'requests', 'Keep your records accurate and your team informed.'),
    item('people', 'People', 'people', 'Good work starts with good company.'),
    item('groups', 'Groups', 'groups', 'A shared space for your hours and ideas.'),
    item('messages', 'Messages', 'chat', 'Stay in the conversation.'),
    item('reports', 'Reports', 'chart', 'See the progress behind your hours.'), ...shared,
  ] },
  supervisor: { label: 'Supervisor workspace', short: 'Supervisor', base: '/supervisor', description: 'Help your interns make progress.', items: [
    item('overview', 'Overview', 'overview', 'Your team’s day, at a glance.'),
    item('interns', 'Interns', 'people', 'The people you are helping grow.'),
    item('attendance', 'Attendance', 'clock', 'Understand attendance across your assigned interns.'),
    item('schedule', 'Schedule', 'calendar', 'Give the week a little structure.'),
    item('requests', 'Requests', 'requests', 'A thoughtful review makes the difference.'),
    item('reports', 'Reports', 'chart', 'Turn recorded hours into a clearer picture.'),
    item('messages', 'Messages', 'chat', 'Keep your team connected.'), ...shared,
  ] },
  administrator: { label: 'Platform administration', short: 'Administrator', base: '/admin', description: 'Keep the whole mesh running well.', items: [
    item('overview', 'Overview', 'overview', 'A steady view of your platform.'),
    item('users', 'Users', 'people', 'Manage accounts and their workspace access.'),
    item('cohorts', 'Cohorts', 'groups', 'Connect interns with the right supervision.'),
    item('moderation', 'Moderation', 'shield', 'Give every report a fair review.'),
    item('audit-log', 'Audit log', 'history', 'A traceable record of administrative decisions.'),
    item('email', 'Email & notifications', 'mail', 'Thoughtful messages, in HourMesh’s voice.'),
    item('system', 'System settings', 'sliders', 'The defaults that support your organization.'), ...shared,
  ] },
};

export function workspacePath(role, page = 'overview', preview = false) {
  const workspace = workspaces[role];
  if (!workspace) return '/app/overview';
  return `${preview ? `/preview/${role}` : workspace.base}/${page}`;
}

export function parseWorkspacePath(path) {
  const parts = path.split('/').filter(Boolean);
  const preview = parts[0] === 'preview';
  const role = preview ? parts[1] : Object.keys(workspaces).find((key) => workspaces[key].base === `/${parts[0]}`);
  const page = parts[preview ? 2 : 1] || 'overview';
  return { role, page, preview, valid: Object.hasOwn(workspaces, role) && workspaces[role].items.some((item) => item.id === page) && parts.length <= (preview ? 3 : 2) };
}

export const workspaceRoutes = Object.entries(workspaces).flatMap(([role, workspace]) => [workspace.base, ...workspace.items.map((item) => workspacePath(role, item.id))]);
export const previewRoutes = Object.entries(workspaces).flatMap(([role, workspace]) => [`/preview/${role}`, ...workspace.items.map((item) => workspacePath(role, item.id, true))]);
