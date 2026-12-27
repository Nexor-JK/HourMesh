import './styles.css';
import { createAuth } from './auth.js';
import { createApi } from './api.js';

const root = document.querySelector('#app');
const brand = '<a class="brand" href="/" aria-label="HourMesh home"><span class="brand-mark" aria-hidden="true"><i></i><i></i><i></i></span>HourMesh<span class="brand-dot">.</span></a>';
const arrow = '<span aria-hidden="true">↗</span>';
let config;
let auth;
let api;
let profile;
let activeUserId;
let generation = 0;

function notice(message, kind = 'error') {
  const element = root.querySelector('#notice');
  if (!element) return;
  element.hidden = !message;
  element.textContent = message;
  element.className = `notice ${kind}`;
  element.setAttribute('role', kind === 'error' ? 'alert' : 'status');
}

function text(selector, value) {
  const element = root.querySelector(selector);
  if (element) element.textContent = value;
}

function focusHeading() {
  const heading = root.querySelector('h1');
  heading?.setAttribute('tabindex', '-1');
  heading?.focus({ preventScroll: true });
}

function renderLogin(message = '') {
  profile = null;
  activeUserId = null;
  document.title = 'HourMesh — Your time, your people';
  root.innerHTML = `
    <div class="welcome-layout">
      <section class="welcome-story" aria-label="About HourMesh">
        <header>${brand}<span class="eyebrow">A little more connected</span></header>
        <div class="story-copy"><p class="overline"><span class="small-line"></span> YOUR TIME, YOUR PEOPLE</p>
          <h2>Good hours.<br>Great <em>company.</em></h2>
          <p>A place for the work you do and the people<br class="desktop-break"> you do it with. Make every hour feel connected.</p>
        </div>
        <div class="mesh-art" aria-hidden="true">
          <div class="orbit orbit-one"></div><div class="orbit orbit-two"></div>
          <div class="art-label label-one"><span class="mini-clock"></span>A moment of focus</div>
          <div class="art-clock"><span class="clock-tick tick-1"></span><span class="clock-tick tick-2"></span><span class="clock-tick tick-3"></span><span class="clock-tick tick-4"></span><div class="clock-hand hour-hand"></div><div class="clock-hand minute-hand"></div><span class="clock-center"></span></div>
          <div class="connection-node node-one">✳</div><div class="connection-node node-two">↗</div><div class="connection-node node-three"></div>
          <div class="art-label label-two"><span class="connected-dots">● ● ●</span> Better, together.</div>
          <span class="art-spark spark-one">+</span><span class="art-spark spark-two">+</span>
        </div>
        <footer class="story-footer"><span>Room to focus. Space to connect.</span><span>EST. 2026 ${arrow}</span></footer>
      </section>
      <main id="main" class="welcome-main">
        <div class="welcome-top"><span class="development-badge"><span></span> In development</span><a class="quiet-link" href="/privacy">Privacy notice ${arrow}</a></div>
        <section class="auth-card" aria-labelledby="welcome-title">
          <div class="welcome-icon" aria-hidden="true">✳</div>
          <p class="overline muted">LET’S GET YOU CONNECTED</p>
          <h1 id="welcome-title">Your day starts here.</h1>
          <p class="auth-description">Sign in to set up your HourMesh profile.<br>One less password. A little more simplicity.</p>
          <div id="notice" class="notice" role="alert" hidden></div>
          <div class="oauth-buttons">
            <button class="oauth-button" type="button" data-provider="google"><svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true"><path fill="#4285f4" d="M21.6 12.2c0-.7-.1-1.4-.2-2.1H12v4h5.4a4.6 4.6 0 0 1-2 3v2.5h3.3c1.9-1.8 2.9-4.3 2.9-7.4Z"/><path fill="#34a853" d="M12 22c2.7 0 5-.9 6.7-2.4L15.4 17c-.9.6-2.1 1-3.4 1-2.6 0-4.9-1.8-5.7-4.1H3v2.6A10 10 0 0 0 12 22Z"/><path fill="#fbbc05" d="M6.3 13.9a6 6 0 0 1 0-3.8V7.5H3a10 10 0 0 0 0 9l3.3-2.6Z"/><path fill="#ea4335" d="M12 6c1.5 0 2.8.5 3.8 1.5l2.8-2.8A9.6 9.6 0 0 0 12 2a10 10 0 0 0-9 5.5l3.3 2.6A6 6 0 0 1 12 6Z"/></svg><span>Continue with Google</span>${arrow}</button>
            <button class="oauth-button" type="button" data-provider="github"><svg width="21" height="21" viewBox="0 0 24 24" aria-hidden="true" fill="currentColor"><path d="M12 .7a11.5 11.5 0 0 0-3.6 22.4c.6.1.8-.2.8-.5v-2.2c-3.2.7-3.9-1.4-3.9-1.4-.5-1.3-1.3-1.6-1.3-1.6-1.1-.8.1-.8.1-.8 1.2.1 1.8 1.2 1.8 1.2 1.1 1.8 2.8 1.3 3.4 1 .1-.8.4-1.3.7-1.6-2.6-.3-5.3-1.3-5.3-5.7 0-1.3.5-2.3 1.2-3.1-.1-.3-.5-1.5.1-3.1 0 0 1-.3 3.2 1.2a11 11 0 0 1 5.8 0C17.2 5 18.2 5.3 18.2 5.3c.6 1.6.2 2.8.1 3.1.7.8 1.2 1.8 1.2 3.1 0 4.4-2.7 5.4-5.3 5.7.4.4.8 1.1.8 2.2v3.2c0 .3.2.6.8.5A11.5 11.5 0 0 0 12 .7Z"/></svg><span>Continue with GitHub</span>${arrow}</button>
          </div>
          <p class="signin-note">New here? Your first sign-in creates your account.</p>
          <div class="auth-divider"></div>
          <p class="privacy-summary"><span aria-hidden="true">◇</span> Your profile starts private. You choose what comes next.</p>
          <p class="privacy-link-copy">Learn how we handle your information in our <a href="/privacy">privacy notice</a>.</p>
        </section>
        <footer class="welcome-bottom"><span>Built for the hours that add up.</span><span>Time tracking & collaboration, coming next ${arrow}</span></footer>
      </main>
    </div>`;
  if (message) notice(message);
  for (const button of root.querySelectorAll('[data-provider]')) {
    button.addEventListener('click', async () => {
      const buttons = root.querySelectorAll('[data-provider]');
      buttons.forEach((item) => { item.disabled = true; });
      button.setAttribute('aria-busy', 'true');
      notice('Connecting to your sign-in provider…', 'info');
      try {
        await auth.signIn(button.dataset.provider);
      } catch (error) {
        notice(error.message);
        buttons.forEach((item) => { item.disabled = false; });
        button.removeAttribute('aria-busy');
      }
    });
  }
}

function accountLayout(content) {
  root.innerHTML = `<div class="account-layout"><header class="account-header">${brand}<div class="header-actions"><a href="/privacy">Privacy</a><button class="text-button" id="signout" type="button">Sign out ${arrow}</button></div></header><main id="main" class="account-main">${content}</main><footer class="account-footer">Your time. Your people. Your pace.<span>HourMesh · In development</span></footer></div>`;
  root.querySelector('#signout').addEventListener('click', signOut);
}

function timezoneOptions(selected = 'Asia/Manila') {
  const select = root.querySelector('#time-zone');
  const zones = Intl.supportedValuesOf ? Intl.supportedValuesOf('timeZone') : ['Asia/Manila', 'UTC'];
  for (const zone of [...new Set(['Asia/Manila', 'UTC', selected, ...zones])]) {
    const option = document.createElement('option');
    option.value = zone;
    option.textContent = zone.replaceAll('_', ' ');
    option.selected = zone === selected;
    select.append(option);
  }
}

function profileInputs(includeUsername = false) {
  return `${includeUsername ? '<label for="username">Username</label><div class="input-with-prefix"><span aria-hidden="true">@</span><input id="username" name="username" autocomplete="username" minlength="3" maxlength="24" pattern="[a-zA-Z][a-zA-Z0-9_]{2,23}" aria-describedby="username-help" required></div><p id="username-help" class="field-help">3–24 letters, numbers, or underscores. Start with a letter.</p>' : ''}
    <label for="display-name">Display name</label><input id="display-name" name="displayName" autocomplete="nickname" maxlength="60" required>
    <label for="time-zone">Time zone</label><select id="time-zone" name="timeZone" required aria-describedby="timezone-help"></select><p id="timezone-help" class="field-help">Your workday will follow this time zone.</p>`;
}

function renderOnboarding(session) {
  document.title = 'Set up your profile — HourMesh';
  accountLayout(`<section class="profile-panel"><p class="overline muted">A NAME FOR YOUR CORNER OF THE MESH</p><h1>Make yourself at home.</h1><p class="section-intro">Choose how you’ll appear on HourMesh. Start with the basics.</p><div id="notice" class="notice" role="alert" hidden></div><form id="profile-form">${profileInputs(true)}<label class="checkbox-label"><input type="checkbox" name="acceptPrivacy" required><span>I’ve read the <a href="/privacy" target="_blank" rel="noopener">privacy notice</a>. I understand that joining a group later will require separate consent to share my time records.</span></label><button class="primary-button" type="submit">Create my profile ${arrow}</button></form></section><aside class="onboarding-aside"><span class="welcome-icon" aria-hidden="true">✳</span><h2>Start with you.</h2><p>Your profile is private in this first version. Friends, shared groups, and time tracking will arrive in the next development stages.</p><div class="aside-note">One account. A place to make your hours count.</div></aside>`);
  const suggestedName = session.user.user_metadata?.full_name || session.user.user_metadata?.name;
  root.querySelector('#display-name').value = typeof suggestedName === 'string' ? suggestedName.slice(0, 60) : '';
  timezoneOptions();
  root.querySelector('#profile-form').addEventListener('submit', async (event) => {
    event.preventDefault();
    const form = event.currentTarget;
    const fields = new FormData(form);
    await saveProfile(form, 'POST', {
      username: fields.get('username'), displayName: fields.get('displayName'),
      timeZone: fields.get('timeZone'), acceptPrivacy: fields.get('acceptPrivacy') === 'on',
    });
  });
  focusHeading();
}

function renderProfile(message = '') {
  document.title = 'Your profile — HourMesh';
  accountLayout(`<section class="profile-panel"><p class="overline muted">YOUR CORNER OF HOURMESH</p><h1>You’re all set.</h1><p class="section-intro">Your profile is ready. Here’s where you can keep it up to date.</p><div class="identity"><div class="avatar" aria-hidden="true"></div><div><strong id="profile-name"></strong><span id="profile-username"></span></div><span class="private-badge">Private profile</span></div><div id="notice" class="notice" role="status" hidden></div><form id="profile-form">${profileInputs()}<button class="primary-button" type="submit">Save changes ${arrow}</button></form></section><aside class="onboarding-aside"><p class="overline muted">WHAT’S NEXT</p><h2>A good foundation.<br>More on the way.</h2><p>This version includes sign-in and your profile. Here’s what we’re building next.</p><ol class="roadmap-list"><li><span>01</span><div><strong>Your daily time record</strong><p>Clock in, take breaks, and see your hours.</p></div></li><li><span>02</span><div><strong>Your people, connected</strong><p>Find friends and build your groups.</p></div></li><li><span>03</span><div><strong>A shared workspace</strong><p>Stay in touch with chat and a live DTR board.</p></div></li></ol></aside>`);
  text('#profile-name', profile.display_name);
  text('#profile-username', `@${profile.username}`);
  text('.avatar', [...profile.display_name][0]?.toUpperCase() || 'H');
  root.querySelector('#display-name').value = profile.display_name;
  timezoneOptions(profile.time_zone);
  if (message) notice(message, 'success');
  root.querySelector('#profile-form').addEventListener('submit', async (event) => {
    event.preventDefault();
    const form = event.currentTarget;
    const fields = new FormData(form);
    await saveProfile(form, 'PATCH', { displayName: fields.get('displayName'), timeZone: fields.get('timeZone') });
  });
  focusHeading();
}

async function saveProfile(form, method, body) {
  const currentGeneration = generation;
  const button = form.querySelector('[type="submit"]');
  button.disabled = true;
  button.setAttribute('aria-busy', 'true');
  notice('Saving your profile…', 'info');
  try {
    const result = await api('/profile', { method, body });
    if (generation !== currentGeneration) return;
    profile = result.profile;
    renderProfile(method === 'POST' ? 'Welcome to HourMesh. Your profile has been created.' : 'Your changes have been saved.');
  } catch (error) {
    if (generation !== currentGeneration) return;
    if (error.status === 401) {
      generation += 1;
      renderLogin(error.message);
      return;
    }
    notice(error.message);
    button.disabled = false;
    button.removeAttribute('aria-busy');
  }
}

async function signOut() {
  generation += 1;
  profile = null;
  // Clear private UI before the network call, including pending profile responses.
  root.innerHTML = `<main id="main" class="loading-screen"><span class="brand">HourMesh</span><p>Signing you out…</p></main>`;
  const { error } = await auth.supabase.auth.signOut({ scope: 'local' });
  if (error) {
    accountLayout('<section class="profile-panel"><h1>Sign-out did not finish.</h1><p>Please check your connection and use Sign out to try again.</p><div id="notice" hidden></div></section>');
    return;
  }
  renderLogin();
}

async function loadAccount(session) {
  const currentGeneration = ++generation;
  activeUserId = session?.user.id ?? null;
  if (!session) { renderLogin(); return; }
  try {
    const result = await api('/profile');
    if (generation !== currentGeneration) return;
    profile = result.profile;
    if (profile) renderProfile();
    else renderOnboarding(session);
  } catch (error) {
    if (generation !== currentGeneration) return;
    if (error.status === 401) { renderLogin(error.message); return; }
    accountLayout('<section class="profile-panel"><h1>A little trouble connecting.</h1><p class="section-intro">Your profile could not be loaded. You can try again or sign out.</p><div id="notice" class="notice" role="alert"></div><button class="primary-button" id="retry" type="button">Try again ↗</button></section>');
    notice(error.message);
    root.querySelector('#retry').addEventListener('click', () => loadAccount(session));
  }
}

function renderPrivacy() {
  document.title = 'Privacy notice — HourMesh';
  root.innerHTML = `<div class="account-layout"><header class="account-header">${brand}<a class="quiet-link" href="/">Back to HourMesh ${arrow}</a></header><main id="main" class="privacy-page"><p class="overline muted">PRIVACY NOTICE · DEVELOPMENT VERSION</p><h1>Your information,<br>treated with care.</h1><p class="section-intro">This notice covers the sign-in and profile features currently available. Updated December 27, 2026.</p><div class="notice info">HourMesh is still in development. Public beta, group sharing, and time recording are not available in this version.</div><h2>What this version stores</h2><p>Supabase Auth handles Google and GitHub sign-in and stores the account identifier, email, and basic profile information returned by the provider. HourMesh stores your chosen username, display name, time zone, and the time and version of your privacy acknowledgment. Your browser stores your sign-in session so you can stay signed in.</p><h2>How we use it</h2><p>These details let you sign in and manage your profile. This version does not request access to your Google files or GitHub repositories. Your profile can only be read through the app by your own account. The project operator and hosting providers may process information to operate and support the service.</p><h2>Sharing comes later, with a choice</h2><p>There is no group sharing in this version. A future group-joining screen will explain which time records become visible and require separate sharing consent. Being friends alone will not give another person access to your time records.</p><h2>Corrections and deletion</h2><p>You can change your display name and time zone from your profile. Self-service account deletion is not available yet. Use the support contact below for access, username correction, or deletion requests. Signing out removes this browser’s session; it does not delete your account.</p><div id="support-contact" class="support-contact"></div><h2>Before the beta opens</h2><p>The project operator still needs to publish their identity and monitored support contact, a retention and backup-deletion schedule, and the final privacy notice. There is currently no automatic retention/deletion schedule configured. Please do not use this development version for sensitive or official records.</p><p class="privacy-end">This is an implementation notice, not a claim that the planned beta is ready for release.</p></main></div>`;
  const contact = root.querySelector('#support-contact');
  if (config?.supportEmail) {
    const link = document.createElement('a');
    link.href = `mailto:${config.supportEmail}`;
    link.textContent = config.supportEmail;
    contact.append('Contact: ', link);
  } else {
    contact.textContent = 'A support contact has not been published yet. If you are testing this version, contact the developer who invited you directly.';
  }
}

async function start() {
  try {
    const response = await fetch('/api/config', { cache: 'no-store', signal: AbortSignal.timeout(10_000) });
    if (!response.ok) throw new Error('Configuration unavailable');
    config = await response.json();
    if (window.location.pathname === '/privacy') { renderPrivacy(); return; }
    auth = createAuth(config);
    api = createApi(auth.supabase);
    let session;
    try {
      session = await auth.restoreSession();
    } catch (error) {
      renderLogin(error.message);
      return;
    }
    await loadAccount(session);
    auth.supabase.auth.onAuthStateChange((event, nextSession) => {
      // The callback must stay synchronous; SDK calls here can deadlock its lock.
      if (event === 'SIGNED_OUT') { generation += 1; renderLogin(); }
      if (event === 'SIGNED_IN' && nextSession?.user.id !== activeUserId) {
        setTimeout(() => { void loadAccount(nextSession); }, 0);
      }
    });
  } catch {
    if (window.location.pathname === '/privacy') { renderPrivacy(); return; }
    root.innerHTML = `<main id="main" class="loading-screen">${brand}<h1>We couldn’t connect.</h1><p>Please try again in a moment.</p><button class="primary-button" id="reload" type="button">Try again ↗</button></main>`;
    root.querySelector('#reload').addEventListener('click', () => window.location.reload());
  }
}

void start();
