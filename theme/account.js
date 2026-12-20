// The account button at the end of the app bar: a silhouette when signed out, initials when signed in,
// with a menu for signing in, account settings, the tool's admin pages and signing out. Part of website-theme.
//
//   <div class="appbar-account" id="appbar-account" data-admin="/admin" hidden></div>   (in .appbar-actions)
//   <script type="module" src="/assets/theme/account.js"></script>
//
// It asks the tool's own /auth/me (SIGNIN.md) who is signed in, and stays hidden in a tool without sign-in.
// data-admin is where the tool's admin pages are; the link only shows to its administrators.
// A page whose server already knows (the sign-in service itself) fills in data-name instead, empty when
// signed out, with data-signin, data-signout and data-account, and data-admin only for those who may.
import { h, icon } from './ui.js';
import { menu } from './patterns.js';

const ACCOUNT = 'https://auth.pegasusesu.org.uk/';

/** "Sam de la Cruz" is SC: the first letters of the first and last words. Empty if there are none. */
export function initials(name) {
  const letters = String(name ?? '').trim().split(/\s+/).map((word) => word.match(/[\p{L}\p{N}]\p{M}*/u)?.[0]).filter(Boolean);
  const picked = letters.length > 1 ? [letters[0], letters[letters.length - 1]] : letters;
  return picked.join('').toLocaleUpperCase('en-GB');
}

/** "00:12:05": a countdown from milliseconds, as hours:minutes:seconds. */
export function countdown(ms) {
  const t = Math.max(0, Math.ceil(ms / 1000));
  return [Math.floor(t / 3600), Math.floor(t / 60) % 60, t % 60].map((n) => String(n).padStart(2, '0')).join(':');
}

/** OSM's hourly allowance for this person: what is left of the total, and when it comes back. */
export function rateText({ limit, remaining, resetAt }, now = Date.now()) {
  const left = resetAt - now;
  return left > 0 ? `OSM requests left: ${remaining} of ${limit} · resets in ${countdown(left)}` : `OSM requests left: ${limit} of ${limit}`;
}

/** The account page's address, saying which tool the person is on so it can offer the way back. Only the origin is sent. */
export function accountFrom(account, origin) {
  const url = new URL(account, origin);
  url.searchParams.set('from', origin);
  return url.href;
}

/** What the menu offers. `name` is null when signed out; `admin` is set only for those who may use it. */
export function accountItems({ name = null, admin = null, account = ACCOUNT, signIn, signOut, osmRate = null }) {
  if (name === null) return [{ label: 'Sign in', href: signIn }, { label: 'Account settings', href: account }];
  return [
    { text: name || 'Signed in' },
    ...(osmRate ? [{ text: rateText(osmRate), note: true }] : []),
    { label: 'Account settings', href: account },
    ...(admin ? [{ label: 'Admin', href: admin }] : []),
    null,
    // Signing out of one Pegasus ESU tool signs the browser out of all of them.
    { label: 'Sign out of all tools', post: signOut },
  ];
}

/** Who is signed in, from the page itself or from the tool. Null if the tool has no answer. */
async function who(el, here) {
  const own = { signIn: el.dataset.signin || `/auth/signin?${new URLSearchParams({ next: here })}`, signOut: el.dataset.signout || '/auth/signout', account: el.dataset.account || ACCOUNT };
  if (el.hasAttribute('data-name')) return { ...own, name: el.dataset.name || null, admin: el.dataset.admin || null };
  const res = await fetch('/auth/me', { cache: 'no-store', headers: { Accept: 'application/json' } });
  // A tool without sign-in answers with "not found", or with a page.
  if (!res.ok || !res.headers.get('Content-Type')?.includes('application/json')) return null;
  const body = await res.json();
  if (!body || !('user' in body)) return null;
  const user = body.user;
  const admin = user && (user.isLeader ?? user.isAdult) === true && user.roles?.includes('admin') ? el.dataset.admin || null : null;
  return { ...own, account: accountFrom(el.dataset.account || body.account || ACCOUNT, location.origin), name: user ? String(user.name ?? '') : null, admin, osmRate: user?.osmRate ?? null };
}

let timer = null;
/** Counts the OSM line down each second while it is on the page. When the time is up the allowance is whole again. */
function tick(el, rate) {
  clearInterval(timer);
  const line = rate && [...el.querySelectorAll('.menu-note')].find((p) => p.textContent.startsWith('OSM requests'));
  if (!line) return;
  timer = setInterval(() => { if (!line.isConnected) return clearInterval(timer); line.textContent = rateText(rate); }, 1000);
}

export async function showAccount(el) {
  let found;
  try { found = await who(el, location.pathname + location.search); } catch { return; /* offline: leave it out */ }
  if (!found) return;
  const signedIn = found.name !== null;
  const letters = signedIn ? initials(found.name) : '';
  const face = h('span.avatar' + (signedIn ? '.signed-in' : ''), { 'aria-hidden': 'true' }, letters || icon('user'));
  const draw = (info) => {
    el.replaceChildren(menu(face, accountItems(info), keep, { buttonClass: 'account-btn', ariaLabel: signedIn ? `Account: ${info.name || 'signed in'}` : 'Account: not signed in' }));
    tick(el, info.osmRate);
  };
  const keep = new Set();
  draw(found);
  el.hidden = false;
  // The allowance moves while the page is used: look again when the menu is opened.
  if (signedIn && !el.hasAttribute('data-name')) {
    el.addEventListener('click', async (e) => {
      if (!e.target.closest?.('.account-btn')) return;
      try { const again = await who(el, location.pathname + location.search); if (again && JSON.stringify(again.osmRate) !== JSON.stringify(found.osmRate)) { found = again; draw(found); } } catch { /* keep what is shown */ }
    });
  }
}

if (typeof document !== 'undefined') {
  const el = document.getElementById('appbar-account');
  if (el) showAccount(el);
}
