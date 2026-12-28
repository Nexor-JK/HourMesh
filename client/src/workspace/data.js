export const samplePeople = [
  { id: 'mika', name: 'Mika Santos', email: 'mika.santos@example.invalid', initials: 'MS', team: 'Product design', hours: 286.5, target: 480, status: 'Working', role: 'Intern' },
  { id: 'ren', name: 'Ren Alcantara', email: 'ren.alcantara@example.invalid', initials: 'RA', team: 'Web development', hours: 312.25, target: 480, status: 'On break', role: 'Intern' },
  { id: 'amara', name: 'Amara Reyes', email: 'amara.reyes@example.invalid', initials: 'AR', team: 'Product design', hours: 264.75, target: 480, status: 'Working', role: 'Intern' },
  { id: 'jonas', name: 'Jonas Lim', email: 'jonas.lim@example.invalid', initials: 'JL', team: 'Web development', hours: 301.5, target: 480, status: 'Working', role: 'Intern' },
  { id: 'bea', name: 'Bea Cruz', email: 'bea.cruz@example.invalid', initials: 'BC', team: 'Quality assurance', hours: 248, target: 480, status: 'Not started', role: 'Intern' },
  { id: 'kira', name: 'Kira Navarro', email: 'kira.navarro@example.invalid', initials: 'KN', team: 'Product design', hours: 0, target: 0, status: 'Active', role: 'Supervisor' },
];

export function initialPreview() {
  return {
    version: 1, clock: 'Working', weekOffset: 0,
    people: structuredClone(samplePeople),
    records: [
      { date: '2026-12-28', start: '08:13', end: '—', break: '45m', hours: '6h 42m', status: 'In progress' },
      { date: '2026-12-23', start: '08:01', end: '17:10', break: '1h', hours: '8h 09m', status: 'Complete' },
      { date: '2026-12-22', start: '08:05', end: '17:02', break: '1h', hours: '7h 57m', status: 'Complete' },
      { date: '2026-12-21', start: '08:00', end: '17:08', break: '1h', hours: '8h 08m', status: 'Complete' },
      { date: '2026-12-18', start: '08:12', end: '17:00', break: '45m', hours: '8h 03m', status: 'Complete' },
    ],
    requests: [
      { id: 'REQ-1042', name: 'Mika Santos', type: 'Time correction', date: '2026-12-23', reason: 'My clock-out did not save after the connection dropped. I finished at 17:10.', status: 'Pending', note: '' },
      { id: 'REQ-1041', name: 'Ren Alcantara', type: 'Leave', date: '2026-12-30', reason: 'Scheduled school clearance appointment.', status: 'Pending', note: '' },
      { id: 'REQ-1038', name: 'Mika Santos', type: 'Leave', date: '2026-12-24', reason: 'Family commitment agreed with my coordinator.', status: 'Approved', note: 'Noted. Please keep your schedule updated.' },
    ],
    groups: [
      { id: 'design', name: 'Design bench', description: 'The small details, and the people behind them.', members: 6, sharing: true, color: 'sage' },
      { id: 'batch', name: 'December cohort', description: 'A little space for everyone in our batch.', members: 18, sharing: false, color: 'peach' },
      { id: 'builders', name: 'After-hours builders', description: 'Side projects, new ideas, and good feedback.', members: 4, sharing: false, color: 'lime' },
    ],
    friends: ['ren', 'amara', 'jonas'], invitations: ['bea'], blocked: [],
    messages: { design: [{ name: 'Amara Reyes', text: 'The updated handoff notes are ready. Let me know if anything needs a second look.', time: '09:42' }, { name: 'Mika Santos', text: 'Thanks, Amara. I’ll take a look after our check-in.', time: '09:46' }], batch: [{ name: 'Kira Navarro', text: 'A reminder to check your records before the end of the week.', time: '08:30' }], builders: [] },
    notifications: [{ id: 'n1', title: 'Your correction is awaiting review', body: 'Your December 23 record has been sent to your supervisor.', time: '12 minutes ago', read: false }, { id: 'n2', title: 'A new invitation from Bea', body: 'Bea Cruz would like to connect with you.', time: '48 minutes ago', read: false }, { id: 'n3', title: 'Next week’s schedule is ready', body: 'Your assigned workdays are available in Schedule.', time: 'Yesterday', read: true }],
    cohorts: [{ name: 'December cohort', supervisor: 'Kira Navarro', members: 18, period: 'Dec 2026 – Mar 2027' }, { name: 'January cohort', supervisor: 'Eli Mendoza', members: 12, period: 'Jan – Apr 2027' }],
    moderation: [{ id: 'MOD-014', subject: 'Repeated unsolicited group invitations', category: 'Unwanted contact', status: 'Open', date: '2026-12-28' }, { id: 'MOD-012', subject: 'Message reported in December cohort', category: 'Group conduct', status: 'Resolved', date: '2026-12-22' }],
    audit: [{ actor: 'Nico Reyes', action: 'Updated cohort assignment', target: 'December cohort', time: 'Dec 28, 09:12' }, { actor: 'Nico Reyes', action: 'Reviewed account access', target: 'Kira Navarro', time: 'Dec 27, 15:06' }, { actor: 'Kira Navarro', action: 'Reviewed a correction', target: 'REQ-1034', time: 'Dec 23, 16:44' }],
    shifts: [], preferences: { email: true, reminders: true }, system: { organization: 'HourMesh Internship Program', support: 'coordinator@example.invalid', timezone: 'Asia/Manila', target: 480 },
  };
}

export function emptyWorkspace() {
  return { ...initialPreview(), clock: 'Not started', people: [], records: [], requests: [], groups: [], friends: [], invitations: [], blocked: [], messages: {}, notifications: [], cohorts: [], moderation: [], audit: [], shifts: [] };
}

export function reportRecords(state, period, preview) {
  const today = preview ? new Date('2026-12-28T12:00:00Z') : new Date();
  const monday = new Date(today);
  monday.setUTCDate(monday.getUTCDate() - (monday.getUTCDay() + 6) % 7);
  const since = period === 'This week' ? monday.toISOString().slice(0, 10) : period === 'This month' ? `${today.toISOString().slice(0, 7)}-01` : '';
  return state.records.filter((record) => record.date >= since && record.date <= today.toISOString().slice(0, 10));
}

export function recordMinutes(record) {
  const match = record.hours.match(/(\d+)h\s*(\d+)m/);
  return match ? Number(match[1]) * 60 + Number(match[2]) : 0;
}

export function loadPreview() {
  try {
    const saved = JSON.parse(localStorage.getItem('hourmesh-interface-preview-v1'));
    if (saved?.version === 1 && ['people', 'records', 'requests', 'groups', 'notifications', 'cohorts', 'moderation', 'audit', 'friends', 'invitations', 'blocked', 'shifts'].every((key) => Array.isArray(saved[key])) && saved.messages && saved.system && saved.preferences) return saved;
  } catch { /* A blocked or outdated store starts a fresh fictional preview. */ }
  return initialPreview();
}
