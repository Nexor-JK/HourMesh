// All markup here is static application copy. User values are set through DOM properties.
export const authCopy = {
  login: { title: 'Welcome back.', description: 'Log in to your HourMesh account and pick up where you left off.', overline: 'YOUR TIME, ALL IN ONE PLACE' },
  signup: { title: 'Create your account.', description: 'A fresh start for your hours. Join with your email or an account you already use.', overline: 'MAKE YOURSELF AT HOME' },
  'forgot-password': { title: 'Forgot your password?', description: 'Enter your email and we’ll send you a link to choose a new password.', overline: 'LET’S GET YOU BACK IN' },
  'verify-email': { title: 'Check your inbox.', description: 'If this address can be registered, you’ll receive a confirmation link. Confirm your email, then finish setting up your profile.', overline: 'ONE MORE STEP TO GET CONNECTED' },
  'reset-password': { title: 'A fresh start.', description: 'Choose a new password for your account. Make it something only you know.', overline: 'RESET YOUR PASSWORD' },
};

function passwordField(id, label, { fresh = false, confirm = false } = {}) {
  return `<label for="${id}">${label}</label><div class="password-input"><input id="${id}" name="${id}" type="password" autocomplete="${fresh ? 'new-password' : 'current-password'}" ${fresh ? 'minlength="12" maxlength="128"' : ''} ${fresh && !confirm ? 'aria-describedby="password-help"' : ''} required><button class="password-toggle" type="button" data-password-toggle="${id}" aria-label="Show ${label.toLowerCase()}" aria-pressed="false">Show</button></div>${fresh && !confirm ? '<p class="field-help" id="password-help">Use at least 12 characters. Spaces are welcome.</p>' : ''}`;
}

export function authForm(mode) {
  const email = '<label for="email">Email address</label><input id="email" name="email" type="email" autocomplete="email" inputmode="email" maxlength="254" placeholder="you@example.com" required>';
  if (mode === 'reset-password') {
    return `<form id="email-form">${passwordField('password', 'New password', { fresh: true })}${passwordField('confirm-password', 'Confirm new password', { fresh: true, confirm: true })}<button class="primary-button" type="submit">Save new password <span aria-hidden="true">↗</span></button></form><p class="auth-switch"><a href="/login">Back to log in</a></p>`;
  }
  if (mode === 'forgot-password') {
    return `<form id="email-form">${email}<button class="primary-button" type="submit">Send reset link <span aria-hidden="true">↗</span></button></form><p class="auth-switch">Remember it now? <a href="/login">Log in</a></p>`;
  }
  if (mode === 'verify-email') {
    return `<p class="verification-help">Open the link in the browser where you signed up. Already confirmed? You can log in below.</p><form id="email-form">${email}<button class="primary-button" type="submit">Resend confirmation <span aria-hidden="true">↗</span></button></form><p class="auth-switch"><a href="/login">Back to log in</a> <span aria-hidden="true">·</span> <a href="/signup">Use another email</a></p>`;
  }
  const signup = mode === 'signup';
  const username = '<label for="signup-username">Username</label><input id="signup-username" name="username" autocomplete="username" minlength="3" maxlength="24" pattern="[a-zA-Z][a-zA-Z0-9_]{2,23}" placeholder="your_username" aria-describedby="signup-username-help" required><p id="signup-username-help" class="field-help">3–24 letters, numbers, or underscores. Start with a letter.</p>';
  const identifier = '<label for="identifier">Username or email</label><input id="identifier" name="identifier" type="text" autocomplete="username" autocapitalize="none" spellcheck="false" maxlength="254" placeholder="Your username or email" required>';
  return `<form id="email-form">${signup ? username + email : identifier}${passwordField('password', 'Password', { fresh: signup })}${signup ? passwordField('confirm-password', 'Confirm password', { fresh: true, confirm: true }) : '<a class="forgot-link" href="/forgot-password">Forgot password?</a>'}${signup ? '<p class="signup-explainer">Confirm your email, then finish your profile to claim your unique username. After that, log in with your username or email.</p>' : '<p class="field-help">Use your email until you finish setting up your username.</p>'}<button class="primary-button" type="submit">${signup ? 'Create account' : 'Log in'} <span aria-hidden="true">↗</span></button><button id="show-confirmation" class="text-button resend-link" type="button" hidden>Resend confirmation email</button></form>`;
}

export function bindPasswordToggles(root) {
  for (const button of root.querySelectorAll('[data-password-toggle]')) {
    button.addEventListener('click', () => {
      const input = root.querySelector(`#${button.dataset.passwordToggle}`);
      const visible = input.type === 'password';
      input.type = visible ? 'text' : 'password';
      button.textContent = visible ? 'Hide' : 'Show';
      button.setAttribute('aria-pressed', String(visible));
      const label = root.querySelector(`label[for="${input.id}"]`).textContent.toLowerCase();
      button.setAttribute('aria-label', `${visible ? 'Hide' : 'Show'} ${label}`);
    });
  }
}
