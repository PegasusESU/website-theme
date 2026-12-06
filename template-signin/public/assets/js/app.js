// The tool's own code starts here.
import { h, put } from '../theme/ui.js';
// import { menu, saveBar, sideNav } from '../theme/patterns.js';

// Sign in or out, in the app bar.
async function account() {
  const bar = document.querySelector('.appbar-actions');
  const res = await fetch('/auth/me', { cache: 'no-store' });
  if (!res.ok) return;
  const { user } = await res.json();
  put(bar, user
    ? h('form', { method: 'post', action: '/auth/signout' }, h('button.btn.btn-ghost', { type: 'submit', title: `Signed in as ${user.name}` }, 'Sign out'))
    : h('a.btn.btn-ghost', { href: `/auth/signin?next=${encodeURIComponent(location.pathname + location.search)}` }, 'Sign in'));
}
account().catch(() => { /* offline: leave the bar as it is */ });
