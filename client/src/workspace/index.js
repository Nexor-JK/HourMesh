import '@fontsource-variable/geist';
import './workspace.css';
import { workspaces, workspacePath, parseWorkspacePath } from '../../../shared/navigation.js';
import { emailTemplates, previewFilename } from '../../../shared/email-templates.js';
import { loadPreview, initialPreview, emptyWorkspace, samplePeople, reportRecords } from './data.js';
import { icon } from './icons.js';
import { escapeHtml as e, avatar, action, empty, field, select, textarea, person, badge } from './ui.js';
import { renderWorkspacePage, peopleCards } from './views.js';

const brand = '<a class="brand hm-brand" data-home href="/app/overview" aria-label="HourMesh home"><span class="brand-mark" aria-hidden="true"><i></i><i></i><i></i></span>HourMesh<span class="brand-dot">.</span></a>';
const sampleProfiles = {
  intern: { display_name: 'Mika Santos', username: 'mika_s', time_zone: 'Asia/Manila' },
  supervisor: { display_name: 'Kira Navarro', username: 'kira_n', time_zone: 'Asia/Manila' },
  administrator: { display_name: 'Nico Reyes', username: 'nico_r', time_zone: 'Asia/Manila' },
};

export function mountWorkspace({ root, preview = false, profile, access = { roles: ['intern'] }, api, onSignOut }) {
  let state = preview ? loadPreview() : emptyWorkspace();
  let route = parseWorkspacePath(location.pathname);
  let role = Object.hasOwn(workspaces, route.role) ? route.role : 'intern';
  let page = route.page || 'overview';
  let thread = state.groups[0]?.id;
  let toastTimer;
  let activeDialog;
  let disposed = false;
  let requestFilter = 'All';
  let reportPeriod = 'This month';
  const controller = new AbortController();
  const allowedRoles = preview ? Object.keys(workspaces) : access.roles;
  let activeProfile = preview ? { ...sampleProfiles[role] } : profile;
  const path = (target) => workspacePath(role, target, preview);
  const context = () => ({ state, role, page, profile: activeProfile, preview, path, thread, reportPeriod });

  function save() {
    if (!preview) return;
    try { localStorage.setItem('hourmesh-interface-preview-v1', JSON.stringify(state)); } catch { /* Preview stays usable when storage is unavailable. */ }
  }
  function toast(message) {
    if (disposed) return;
    const node = root.querySelector('#hm-toast');
    node.textContent = message;
    node.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => { if (node.isConnected) node.hidden = true; }, 5500);
  }
  function audit(actionName, target) {
    state.audit.unshift({ actor: activeProfile.display_name, action: actionName, target, time: 'Just now · Preview' });
  }
  function navMarkup() {
    return workspaces[role].items.map((item, index) => `<a data-nav href="${path(item.id)}" ${page === item.id ? 'aria-current="page"' : ''} class="hm-nav-link ${index === workspaces[role].items.length - 2 ? 'hm-nav-support' : ''}">${icon(item.icon)}<span>${item.label}</span>${item.id === 'requests' && state.requests.some((r) => r.status === 'Pending') ? `<small>${state.requests.filter((r) => r.status === 'Pending').length}</small>` : ''}${item.id === 'notifications' && state.notifications.some((n) => !n.read) ? '<i class="hm-unread-dot" aria-label="Unread notifications"></i>' : ''}</a>`).join('');
  }
  function shell() {
    root.innerHTML = `<div class="hm-app ${preview ? 'is-preview' : ''}">${preview ? `<div class="hm-preview-bar"><span><strong>Design preview</strong><span class="hm-preview-explainer"> · Fictional data. Changes stay in this browser.</span></span><div><button data-action="reset-preview">Reset preview</button><a href="/login">Back to login ${icon('arrow')}</a></div></div>` : ''}<aside class="hm-sidebar">${brand}<div class="hm-workspace-switch"><span class="hm-switch-label">YOUR WORKSPACE</span><label><span class="sr-only">Choose workspace</span><select id="workspace-role">${allowedRoles.map((key) => `<option value="${key}" ${role === key ? 'selected' : ''}>${workspaces[key].short}</option>`).join('')}</select>${icon('chevron')}</label></div><nav class="hm-navigation" aria-label="Workspace navigation">${navMarkup()}</nav><div class="hm-sidebar-footer"><div class="hm-sidebar-note">${icon('leaf')}<p>Room to focus.<br>Space to connect.</p></div><a data-nav href="${path('settings')}" class="hm-sidebar-person">${avatar(activeProfile.display_name)}<span><strong>${e(activeProfile.display_name)}</strong><small>${workspaces[role].short}</small></span>${icon('gear')}</a></div></aside><div class="hm-workspace"><header class="hm-topbar"><button class="hm-icon-button hm-mobile-menu" data-action="open-menu" aria-label="Open navigation">${icon('menu')}</button><div class="hm-breadcrumb">Workspace <span>/</span> <strong id="hm-breadcrumb-page"></strong></div><button class="hm-global-search" data-action="search">${icon('search')}<span>Find a page</span><kbd>Ctrl K</kbd></button><a data-nav href="${path('notifications')}" class="hm-icon-button hm-top-notifications" aria-label="Open notifications">${icon('bell')}${state.notifications.some((n) => !n.read) ? '<i></i>' : ''}</a><details class="hm-account-menu"><summary aria-label="Account menu">${avatar(activeProfile.display_name)}</summary><div><a data-nav href="${path('settings')}">${icon('gear')} Account settings</a><button data-action="signout">${icon('signout')}${preview ? 'Exit preview' : 'Sign out'}</button></div></details></header><main id="main" class="hm-main"><div class="hm-page-heading"><div><p class="hm-kicker" id="hm-kicker"></p><h1 id="hm-title" tabindex="-1"></h1><p id="hm-description"></p></div><div class="hm-heading-date">${icon('calendar')}<span>${preview ? 'Mon, Dec 28, 2026' : new Intl.DateTimeFormat('en', { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric', timeZone: activeProfile.time_zone || 'Asia/Manila' }).format(new Date())}</span></div></div><div id="hm-page" class="hm-page"></div><footer class="hm-footer"><span>Your time. Your people. Your pace.</span><span>HourMesh ${preview ? '· Interface preview' : '· Workspace'}</span></footer></main></div><dialog id="hm-dialog" class="hm-dialog" aria-labelledby="hm-dialog-title"></dialog><dialog id="hm-mobile-dialog" class="hm-mobile-dialog" aria-label="Workspace navigation"><header>${brand}<button class="hm-icon-button" data-action="close-menu" aria-label="Close navigation">${icon('close')}</button></header><label class="hm-field"><span>Workspace</span><select id="mobile-workspace-role">${allowedRoles.map((key) => `<option value="${key}" ${role === key ? 'selected' : ''}>${workspaces[key].short}</option>`).join('')}</select></label><nav aria-label="Mobile workspace navigation">${navMarkup()}</nav></dialog><div id="hm-toast" class="hm-toast" role="status" hidden></div></div>`;
    root.querySelectorAll('[data-home]').forEach((link) => { link.href = path('overview'); link.dataset.nav = ''; });
    render();
  }
  function render(focus = false) {
    if (disposed) return;
    const item = workspaces[role]?.items.find((item) => item.id === page);
    const authorized = allowedRoles.includes(role);
    root.querySelector('#hm-kicker').textContent = workspaces[role]?.label || 'HOURMESH';
    root.querySelector('#hm-title').textContent = !authorized ? 'This workspace is not assigned to you.' : !item ? 'That page isn’t here.' : page === 'overview' ? `Welcome back, ${activeProfile.display_name.split(' ')[0]}.` : item.label;
    root.querySelector('#hm-description').textContent = item?.description || 'Choose an available page from your workspace navigation.';
    root.querySelector('#hm-breadcrumb-page').textContent = item?.label || 'Unavailable';
    document.title = `${item?.label || 'Workspace'} — HourMesh`;
    root.querySelector('#hm-page').innerHTML = !authorized ? empty('Your account stays in its assigned workspace', 'Contact your coordinator if you need additional access.', 'shield') : !item ? empty('Let’s find your way back', 'Use the navigation to open an available page.', 'info') : renderWorkspacePage(context());
    root.querySelectorAll('a[data-nav]').forEach((link) => {
      if (new URL(link.href).pathname === path(page)) link.setAttribute('aria-current', 'page');
      else link.removeAttribute('aria-current');
    });
    requestFilter = 'All';
    if (focus) root.querySelector('#hm-title').focus({ preventScroll: true });
  }
  function navigate(href, replace = false) {
    const next = parseWorkspacePath(new URL(href, location.origin).pathname);
    if (!workspaces[next.role] || next.preview !== preview) { location.assign(href); return; }
    closeDialog();
    root.querySelector('#hm-mobile-dialog')?.close();
    const changedRole = role !== next.role;
    role = next.role; page = next.page;
    if (preview && changedRole) activeProfile = { ...sampleProfiles[role] };
    if (replace) history.replaceState({}, '', href); else history.pushState({}, '', href);
    if (changedRole) shell(); else render(true);
    window.scrollTo({ top: 0, behavior: 'instant' });
  }
  function closeDialog() { root.querySelector('#hm-dialog')?.close(); activeDialog = null; }
  function dialog(title, content, formKind, id) {
    const node = root.querySelector('#hm-dialog');
    activeDialog = { kind: formKind, id };
    node.innerHTML = `<header><div><p class="hm-kicker">${preview ? 'HOURMESH · DESIGN PREVIEW' : 'HOURMESH'}</p><h2 id="hm-dialog-title">${title}</h2></div><button class="hm-icon-button" data-action="close-dialog" aria-label="Close dialog">${icon('close')}</button></header>${content}`;
    if (!node.open) node.showModal();
  }
  const formEnd = (label = 'Save', buttons = '') => `<p id="dialog-error" class="hm-form-error" role="alert"></p><footer>${action('Cancel', 'close-dialog', null, 'secondary')}${buttons || `<button class="hm-button dark" type="submit">${label}${icon('check')}</button>`}</footer></form>`;
  const formStart = '<form id="dialog-form" class="hm-form">';
  function previewOnly() { if (preview) return true; toast('Your organization has not activated this workflow yet.'); return false; }
  function openAction(name, id) {
    if (name === 'close-dialog') { closeDialog(); return; }
    if (name === 'open-menu') { root.querySelector('#hm-mobile-dialog').showModal(); return; }
    if (name === 'close-menu') { root.querySelector('#hm-mobile-dialog').close(); return; }
    if (name === 'signout') { if (preview) location.assign('/login'); else void onSignOut(); return; }
    if (name === 'search') {
      dialog('Find your way', `<label class="hm-search-field">${icon('search')}<span class="sr-only">Search workspace pages</span><input id="workspace-search" placeholder="Search pages…" autocomplete="off"></label><nav class="hm-search-results" aria-label="Search results">${workspaces[role].items.map((item) => `<a data-nav href="${path(item.id)}" data-page-name="${item.label.toLowerCase()}">${icon(item.icon)}<span><strong>${item.label}</strong><small>${item.description}</small></span>${icon('right')}</a>`).join('')}</nav>`, 'search');
      root.querySelector('#workspace-search').focus(); return;
    }
    if (name === 'email-preview') {
      const template = emailTemplates.find((template) => template.key === id);
      if (template) dialog(template.title, `<p class="hm-small">Subject: ${e(template.subject)}</p><iframe class="hm-email-frame" sandbox="" title="${e(template.title)} email preview" src="/email-previews/${encodeURIComponent(previewFilename(template))}"></iframe>`, 'email');
      return;
    }
    if (name === 'export') { exportCsv(); return; }
    if (['previous-week', 'next-week', 'current-week'].includes(name)) {
      state.weekOffset = name === 'current-week' ? 0 : state.weekOffset + (name === 'next-week' ? 1 : -1);
      render(); return;
    }
    if (!previewOnly()) return;
    if (name === 'reset-preview') { state = initialPreview(); save(); shell(); toast('The fictional preview has been reset.'); return; }
    if (['clock-in', 'break', 'resume', 'clock-out'].includes(name)) {
      if (name === 'clock-out') { dialog('Finish your workday?', '<p>Your preview workday will be marked complete. This does not save a real time record.</p>' + formStart + formEnd('Clock out'), 'clock-out'); return; }
      const transitions = { 'clock-in': ['Not started', 'Working'], break: ['Working', 'On break'], resume: ['On break', 'Working'] };
      if (state.clock !== transitions[name][0]) return;
      state.clock = transitions[name][1]; save(); render(); toast(`Preview session: ${state.clock.toLowerCase()}.`); return;
    }
    if (name === 'new-request') { dialog('A little attention to your record', formStart + select('Request type', 'type', ['Time correction', 'Leave']) + field('Date', 'date', 'date', '2026-12-28', 'required') + field('Correct clock-in (if applicable)', 'start', 'time') + field('Correct clock-out (if applicable)', 'end', 'time') + textarea('Tell your supervisor what happened', 'reason', 'required minlength="10" maxlength="600"') + formEnd('Send request'), 'new-request'); return; }
    if (name === 'request-detail' || name === 'review-request') {
      const request = state.requests.find((request) => request.id === id); if (!request) return;
      const content = `<div class="hm-dialog-summary">${person(request.name, `${request.id} · ${request.type}`)}${badge(request.status)}</div><p class="hm-small">Date: ${e(request.date)}</p><p>${e(request.reason)}</p>${request.note ? `<p class="hm-review-note">${e(request.note)}</p>` : ''}`;
      dialog(name === 'review-request' ? 'Give this request a review' : 'Your request', content + (name === 'review-request' && request.status === 'Pending' ? formStart + textarea('Review note (required when declining)', 'note', 'maxlength="600"') + formEnd('', '<button class="hm-button secondary" type="submit" name="decision" value="Declined">Decline</button><button class="hm-button dark" type="submit" name="decision" value="Approved">Approve</button>') : ''), 'review-request', id); return;
    }
    if (name === 'record-detail') {
      const record = state.records.find((record) => record.date === id); if (!record) return;
      dialog('A day in your time record', `<p class="hm-small">${e(record.date)} · Asia/Manila</p><dl class="hm-detail-list">${[['Clock in', record.start], ['Clock out', record.end], ['Break', record.break], ['Working time', record.hours]].map(([label, value]) => `<div><dt>${label}</dt><dd>${e(value)}</dd></div>`).join('')}</dl>${badge(record.status)}<p class="hm-small">Something doesn’t look right? Submit a correction request.</p><a data-nav class="hm-button secondary" href="${path('requests')}">Open requests ${icon('arrow')}</a>`, 'record'); return;
    }
    if (name === 'new-shift') { dialog('Give the day a plan', formStart + field('Shift title', 'title', 'text', '', 'required maxlength="80"') + field('Date', 'date', 'date', '2026-12-28', 'required') + field('Start time', 'start', 'time', '08:00', 'required') + field('End time', 'end', 'time', '17:00', 'required') + select('Location', 'location', ['On site', 'Remote', 'Hybrid']) + formEnd('Add shift'), 'new-shift'); return; }
    if (name === 'shift-detail') { dialog('Your scheduled workday', '<p>Product design · December cohort</p><dl class="hm-detail-list"><div><dt>Time</dt><dd>8:00 AM – 5:00 PM</dd></div><div><dt>Location</dt><dd>Studio 02 · On site</dd></div><div><dt>Supervisor</dt><dd>Kira Navarro</dd></div></dl><p class="hm-small">Contact your supervisor if your availability changes.</p>', 'shift'); return; }
    if (name === 'intern-detail' || name === 'user-detail') {
      const user = state.people.find((person) => person.id === id); if (!user) return;
      dialog(name === 'user-detail' ? 'Account & workspace access' : 'Intern progress', `<div class="hm-dialog-summary">${person(user.name, user.email)}${badge(user.status)}</div><dl class="hm-detail-list"><div><dt>Team</dt><dd>${e(user.team)}</dd></div><div><dt>Workspace</dt><dd>${e(user.role)}</dd></div><div><dt>Recorded hours</dt><dd>${user.hours} / ${user.target || '—'}</dd></div></dl>${name === 'user-detail' ? formStart + select('Assigned role', 'role', ['Intern', 'Supervisor', 'Administrator'], user.role) + '<p class="hm-small">This changes fictional preview data only. Real role assignment requires a trusted operator.</p>' + formEnd('Update preview role') : ''}`, 'user-detail', id); return;
    }
    if (name === 'invite-user') { dialog('Invite someone into the mesh', formStart + field('Full name', 'name', 'text', '', 'required maxlength="60"') + field('Email address', 'email', 'email', '', 'required maxlength="254"') + select('Workspace role', 'role', ['Intern', 'Supervisor', 'Administrator']) + '<p class="hm-small">Preview only. No invitation email will be sent.</p>' + formEnd('Prepare invitation'), 'invite-user'); return; }
    if (name === 'new-group') { dialog('A new space to connect', formStart + field('Group name', 'name', 'text', '', 'required minlength="3" maxlength="60"') + textarea('What is this group for?', 'description', 'required maxlength="160"') + '<label class="hm-consent"><input type="checkbox" name="sharing"><span>I choose to share my time records with members of this group. I can withdraw this choice later.</span></label>' + formEnd('Create group'), 'new-group'); return; }
    if (name === 'group-detail') {
      const group = state.groups.find((group) => group.id === id); if (!group) return;
      dialog(e(group.name), `<p>${e(group.description)}</p><p class="hm-small">${group.members} equal members · No group administrator</p><div class="hm-dialog-people">${state.people.slice(0, 4).map((p, i) => person(p.name, p.team, i)).join('')}</div><h3>Shared time-record board</h3>${group.sharing ? '<p class="hm-small">Sample board · Mika 6h 42m · Ren 5h 58m · Amara 6h 17m</p>' : '<p class="hm-small">Your time records are private. Choose whether to share below.</p>'}${formStart}<label class="hm-consent"><input type="checkbox" name="sharing" ${group.sharing ? 'checked' : ''}><span>Share my time records with this group’s members.</span></label>${formEnd('Save sharing choice')}`, 'group-sharing', id); return;
    }
    if (name === 'select-thread') { thread = id; render(); return; }
    if (name === 'find-people') { dialog('Find your people', `<div class="hm-dialog-people">${samplePeople.filter((p) => p.id !== 'mika' && !state.friends.includes(p.id) && !state.blocked.includes(p.id)).map((p) => `<div class="hm-dialog-summary">${person(p.name, p.team)}${action('Connect', 'connect-person', 'plus', 'secondary', `data-id="${p.id}"`)}</div>`).join('') || '<p>You’re connected to everyone in this preview.</p>'}</div>`, 'find-people'); return; }
    if (name === 'manage-friend') { const person = state.people.find((p) => p.id === id); if (!person) return; dialog('Manage your connection', `<p>You are connected with ${e(person.name)}.</p><p class="hm-small">Blocking removes this person from your preview friends list.</p>${formStart}${formEnd('Block connection')}`, 'block-person', id); return; }
    if (['accept-friend', 'unblock-person', 'connect-person'].includes(name)) {
      if (name === 'accept-friend') { state.invitations = state.invitations.filter((value) => value !== id); if (!state.friends.includes(id)) state.friends.push(id); }
      if (name === 'unblock-person') state.blocked = state.blocked.filter((value) => value !== id);
      if (name === 'connect-person') { closeDialog(); if (!state.friends.includes(id)) state.friends.push(id); }
      save(); render(); toast('Preview connection updated.'); return;
    }
    if (name === 'read-all' || name === 'read-notification') { state.notifications.forEach((notification) => { if (name === 'read-all' || notification.id === id) notification.read = true; }); save(); shell(); toast('Preview notifications marked as read.'); return; }
    if (name === 'new-cohort') { dialog('Start a new cohort', formStart + field('Cohort name', 'name', 'text', '', 'required maxlength="60"') + field('Assigned supervisor', 'supervisor', 'text', '', 'required maxlength="60"') + field('Internship period', 'period', 'text', '', 'required maxlength="80" placeholder="January – April 2027"') + formEnd('Create cohort'), 'new-cohort'); return; }
    if (name === 'cohort-detail') { const cohort = state.cohorts[Number(id)]; if (!cohort) return; dialog(e(cohort.name), `<dl class="hm-detail-list"><div><dt>Supervisor</dt><dd>${e(cohort.supervisor)}</dd></div><div><dt>Interns</dt><dd>${cohort.members}</dd></div><div><dt>Period</dt><dd>${e(cohort.period)}</dd></div></dl><p class="hm-small">Supervisory access applies to this assignment. It does not grant access to private group messages.</p>`, 'cohort'); return; }
    if (name === 'moderation-detail') { const report = state.moderation.find((r) => r.id === id); if (!report) return; dialog('Review a report', `<p class="hm-small">${e(report.id)} · ${e(report.category)}</p><p>${e(report.subject)}</p>${badge(report.status)}${report.status === 'Open' ? formStart + textarea('Resolution note', 'note', 'required minlength="10" maxlength="600"') + formEnd('Resolve report') : `<p>${e(report.note || 'This report has been reviewed.')}</p>`}`, 'moderation-detail', id); }
  }

  async function submit(event) {
    const form = event.target;
    if (!['dialog-form', 'workspace-profile-form', 'message-form', 'system-form'].includes(form.id)) return;
    event.preventDefault();
    const values = Object.fromEntries(new FormData(form));
    if (form.id === 'workspace-profile-form') {
      const button = form.querySelector('button[type="submit"]');
      const feedback = form.querySelector('#profile-feedback');
      button.disabled = true; feedback.textContent = 'Saving your profile…';
      try {
        if (!values.displayName.trim()) throw new Error('Enter a display name.');
        if (preview) activeProfile = { ...activeProfile, display_name: values.displayName.trim(), time_zone: values.timeZone };
        else { const result = await api('/profile', { method: 'PATCH', body: { displayName: values.displayName, timeZone: values.timeZone } }); if (disposed) return; activeProfile = result.profile; }
        shell(); toast(preview ? 'Preview profile updated for this session.' : 'Your profile has been saved.');
      } catch (error) { if (disposed) return; feedback.textContent = error.message; feedback.setAttribute('role', 'alert'); button.disabled = false; }
      return;
    }
    if (!previewOnly()) return;
    if (form.id === 'message-form') {
      if (!thread || !values.message.trim()) return;
      (state.messages[thread] ||= []).push({ name: activeProfile.display_name, text: values.message.trim(), time: 'Just now' }); save(); render(); root.querySelector('#message-text').focus(); return;
    }
    if (form.id === 'system-form') { state.system = { ...values, target: Number(values.target) }; audit('Updated preview defaults', values.organization); save(); toast('Preview defaults saved.'); return; }
    const { kind, id } = activeDialog || {};
    const fail = (message) => { root.querySelector('#dialog-error').textContent = message; };
    if (kind === 'new-request') {
      if (values.reason.trim().length < 10) { fail('Add a little more detail so your supervisor can review this request.'); return; }
      if (values.start && values.end && values.end <= values.start) { fail('Clock-out must be after clock-in for this same-day preview.'); return; }
      state.requests.unshift({ ...values, reason: values.reason.trim(), name: activeProfile.display_name, id: `REQ-${Date.now().toString().slice(-6)}`, status: 'Pending', note: '' });
    } else if (kind === 'review-request') {
      const request = state.requests.find((r) => r.id === id); if (!request || request.status !== 'Pending') return;
      const decision = event.submitter?.value;
      if (!['Approved', 'Declined'].includes(decision)) return;
      if (decision === 'Declined' && !values.note.trim()) { fail('Add a reason before declining the request.'); return; }
      request.status = decision; request.note = values.note.trim(); audit(`${decision} preview request`, id);
    } else if (kind === 'clock-out') { if (!['Working', 'On break'].includes(state.clock)) return; state.clock = 'Finished'; state.records[0].status = 'Complete'; state.records[0].end = '15:40'; }
    else if (kind === 'new-shift') { if (values.end <= values.start) { fail('End time must be after start time.'); return; } state.shifts.push(values); }
    else if (kind === 'invite-user') { state.people.push({ ...values, id: crypto.randomUUID(), team: 'Unassigned', status: 'Invited', hours: 0, target: 480 }); audit('Prepared preview invitation', values.email); }
    else if (kind === 'user-detail') { const user = state.people.find((p) => p.id === id); if (user) { user.role = values.role; audit('Updated preview role', user.name); } }
    else if (kind === 'new-group') state.groups.push({ id: crypto.randomUUID(), name: values.name.trim(), description: values.description.trim(), members: 1, sharing: values.sharing === 'on', color: 'sage' });
    else if (kind === 'group-sharing') { const group = state.groups.find((g) => g.id === id); if (group) group.sharing = values.sharing === 'on'; }
    else if (kind === 'block-person') { state.friends = state.friends.filter((value) => value !== id); if (!state.blocked.includes(id)) state.blocked.push(id); }
    else if (kind === 'new-cohort') { state.cohorts.push({ ...values, members: 0 }); audit('Created preview cohort', values.name); }
    else if (kind === 'moderation-detail') { const report = state.moderation.find((r) => r.id === id); if (report) { report.status = 'Resolved'; report.note = values.note.trim(); audit('Resolved preview report', id); } }
    save(); closeDialog(); render(); toast(kind === 'invite-user' ? 'Preview invitation prepared. No email was sent.' : 'Preview updated. No live records were changed.');
  }
  function filter() {
    const search = (root.querySelector('#page-search')?.value || '').toLowerCase();
    const status = root.querySelector('#page-filter')?.value || 'All';
    const rows = [...root.querySelectorAll('#hm-page [data-search]')];
    rows.forEach((row) => { row.hidden = !row.dataset.search.includes(search) || (status !== 'All' && row.dataset.status !== status); });
    const count = root.querySelector('#result-count'); if (count) count.textContent = `${rows.filter((r) => !r.hidden).length} results`;
  }
  function exportCsv() {
    const entries = ['users', 'interns', 'attendance'].includes(page) ? state.people.map((p) => ({ name: p.name, team: p.team, role: p.role, status: p.status, hours: p.hours })) : page === 'reports' ? reportRecords(state, reportPeriod, preview) : state.records;
    if (!entries.length) { toast('There are no records to export yet.'); return; }
    const keys = Object.keys(entries[0]);
    const escapeCell = (value) => { let text = String(value ?? ''); if (/^[=+\-@\t\r]/.test(text)) text = `'${text}`; return `"${text.replaceAll('"', '""')}"`; };
    const csv = [keys, ...entries.map((entry) => keys.map((key) => entry[key]))].map((row) => row.map(escapeCell).join(',')).join('\r\n');
    const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
    const link = document.createElement('a'); link.href = url; link.download = `hourmesh-${preview ? 'preview-' : ''}${page}.csv`; link.click(); setTimeout(() => URL.revokeObjectURL(url), 1000);
    toast(preview ? 'Sample records exported. This file is labeled as a preview.' : 'Records exported.');
  }
  root.addEventListener('click', (event) => {
    const link = event.target.closest('a[data-nav]');
    if (link && !event.ctrlKey && !event.metaKey && !event.shiftKey && event.button === 0) { event.preventDefault(); navigate(link.getAttribute('href')); return; }
    const button = event.target.closest('[data-action]'); if (button && !button.disabled) openAction(button.dataset.action, button.dataset.id);
    const requestTab = event.target.closest('[data-request-filter]');
    if (requestTab) { requestFilter = requestTab.dataset.requestFilter; root.querySelectorAll('[data-request-filter]').forEach((tab) => tab.setAttribute('aria-pressed', String(tab === requestTab))); root.querySelectorAll('tr[data-status]').forEach((row) => { row.hidden = requestFilter !== 'All' && row.dataset.status !== requestFilter; }); }
    const peopleTab = event.target.closest('[data-people-tab]'); if (peopleTab) { root.querySelectorAll('[data-people-tab]').forEach((tab) => tab.setAttribute('aria-pressed', String(tab === peopleTab))); root.querySelector('#people-list').innerHTML = peopleCards(context(), peopleTab.dataset.peopleTab); }
    const notificationTab = event.target.closest('[data-notification-filter]'); if (notificationTab) { root.querySelectorAll('[data-notification-filter]').forEach((tab) => tab.setAttribute('aria-pressed', String(tab === notificationTab))); root.querySelectorAll('[data-read]').forEach((row) => { row.hidden = notificationTab.dataset.notificationFilter === 'unread' && row.dataset.read === 'true'; }); }
  }, { signal: controller.signal });
  root.addEventListener('submit', (event) => { void submit(event); }, { signal: controller.signal });
  root.addEventListener('input', (event) => {
    if (event.target.id === 'page-search') filter();
    if (event.target.id === 'workspace-search') root.querySelectorAll('[data-page-name]').forEach((link) => { link.hidden = !link.dataset.pageName.includes(event.target.value.toLowerCase()); });
  }, { signal: controller.signal });
  root.addEventListener('change', (event) => {
    if (['workspace-role', 'mobile-workspace-role'].includes(event.target.id)) navigate(workspacePath(event.target.value, 'overview', preview));
    if (event.target.id === 'page-filter') filter();
    if (event.target.id === 'report-period') { reportPeriod = event.target.value; render(); root.querySelector('#report-period').focus(); }
    if (event.target.dataset.preference && preview) { state.preferences[event.target.dataset.preference] = event.target.checked; save(); toast('Preview preference saved.'); }
  }, { signal: controller.signal });
  window.addEventListener('popstate', () => navigate(location.href, true), { signal: controller.signal });
  window.addEventListener('keydown', (event) => { if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') { event.preventDefault(); openAction('search'); } }, { signal: controller.signal });
  if (!workspaces[role]) { role = 'intern'; page = 'unavailable'; }
  if (location.pathname === '/account' || !route.role) history.replaceState({}, '', path(page));
  shell();
  return () => { disposed = true; controller.abort(); clearTimeout(toastTimer); closeDialog(); root.querySelector('#hm-mobile-dialog')?.close(); };
}
