// Pegasus ESU sign-in for a tool's Worker. See SIGNIN.md.
//
//   import { signIn } from 'pegasus-website-theme/signin';
//   const auth = signIn({ clientId: 'kit-hire' });
//
// The Worker asks the sign-in service over its AUTH service binding and keeps one cookie of its own.
// Only Web APIs here: this is bundled into Workers.

const AUTH_ORIGIN = 'https://auth.pegasusesu.org.uk';
const MINUTE = 60000;
/** How long a person has to get through sign-in. */
const PENDING_SECONDS = 600;
/** The longest any sign-in lasts. The sign-in service ends it sooner; the cookie only has to outlast it. */
const COOKIE_SECONDS = 90 * 24 * 3600;
/**
 * The shortest "typed their password recently" that can be asked for. The service accepts a password up
 * to 5 minutes old when it sends someone back, so anything near that would send them round again.
 */
export const RECENT_MINUTES = 10;

const base64url = (bytes) => btoa(String.fromCharCode(...new Uint8Array(bytes))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const randomKey = () => base64url(crypto.getRandomValues(new Uint8Array(32)));
const pack = (value) => base64url(new TextEncoder().encode(JSON.stringify(value)));
const unpack = (text) => {
  try { return JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(text.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0)))); } catch { return null; }
};
const esc = (v) => String(v).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

function readCookie(request, name) {
  for (const part of (request.headers.get('Cookie') || '').split(';')) {
    const at = part.indexOf('=');
    if (at > 0 && part.slice(0, at).trim() === name) return part.slice(at + 1).trim();
  }
  return '';
}
// __Host- cookies must be Secure, Path=/ and have no Domain, so no other subdomain can set them.
const cookie = (name, value, seconds) => `${name}=${value}; Path=/; Max-Age=${seconds}; HttpOnly; Secure; SameSite=Lax`;

const HEADERS = {
  'Cache-Control': 'no-store',
  'Referrer-Policy': 'no-referrer',
  'X-Content-Type-Options': 'nosniff',
  'Strict-Transport-Security': 'max-age=31536000',
  'Content-Security-Policy': "default-src 'none'; style-src 'self'; font-src 'self'; img-src 'self'; form-action 'self'; frame-ancestors 'none'; base-uri 'none'",
};
function redirect(location, cookies = []) {
  const headers = new Headers({ ...HEADERS, Location: location });
  for (const c of cookies) headers.append('Set-Cookie', c);
  return new Response(null, { status: 303, headers });
}
function page(status, title, message, href, label) {
  const body = `<!doctype html><html lang="en-GB"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>${esc(title)}</title><link rel="stylesheet" href="/assets/theme/styles.css"></head><body><main class="workspace"><div class="page-head"><div><h1>${esc(title)}</h1></div></div><section class="panel"><p>${esc(message)}</p><p><a class="btn btn-solid" href="${esc(href)}">${esc(label)}</a></p></section></main></body></html>`;
  return new Response(body, { status, headers: { ...HEADERS, 'Content-Type': 'text/html; charset=utf-8' } });
}
const json = (status, body) => Response.json(body, { status, headers: HEADERS });

/** A path on this site to come back to, or "/". Never another site. */
export function localPath(value) {
  if (typeof value !== 'string' || value.length > 1024 || !/^\/(?![/\\])[^\\\u0000-\u001f]*$/.test(value)) return '/';
  return value.startsWith('/auth/') ? '/' : value;
}

/** Whether a request that changes something came from this site's own pages. */
export const sameOrigin = (request) => request.headers.get('Origin') === new URL(request.url).origin;

const wantsPage = (request) => request.headers.get('Sec-Fetch-Mode') === 'navigate' || (request.headers.get('Accept') || '').includes('text/html');
const changes = (request) => !['GET', 'HEAD', 'OPTIONS'].includes(request.method);

/** A leader (isAdult is the same answer, kept for sign-in services older than isLeader). */
export const isLeader = (user) => (user?.isLeader ?? user?.isAdult) === true;
export const isAdmin = (user) => isLeader(user) && user.roles.includes('admin');

/**
 * @param {object} options
 * @param {string} options.clientId        this tool's name in the sign-in service's list of apps
 * @param {boolean} [options.leadersOnly]  leaders only (adultsOnly is the old name for the same thing)
 * @param {number} [options.passwordHours] leaders-only tools ask for the password again once it was typed
 *                                         longer ago than this (default 12): for shared devices
 */
export function signIn({ clientId, leadersOnly = false, adultsOnly = false, passwordHours = 12 } = {}) {
  leadersOnly = leadersOnly || adultsOnly;
  if (!/^[a-z0-9][a-z0-9-]*$/.test(clientId || '')) throw new Error('signIn needs the clientId this tool has in the sign-in service.');
  const SESSION = `__Host-${clientId}_session`;
  const PENDING = `__Host-${clientId}_signin`;

  const service = (env) => {
    if (!env.AUTH) throw new Error('The AUTH service binding is missing from wrangler.jsonc.');
    return env.AUTH;
  };
  const authOrigin = (env) => env.AUTH_ORIGIN || AUTH_ORIGIN;

  const signInPath = (next = '/', { password = false } = {}) => `/auth/signin?${new URLSearchParams({ next: localPath(next), ...(password ? { password: '1' } : {}) })}`;

  async function begin(request, env) {
    const url = new URL(request.url);
    const pending = { state: randomKey(), verifier: randomKey(), next: localPath(url.searchParams.get('next')), password: url.searchParams.get('password') === '1' };
    const challenge = base64url(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(pending.verifier)));
    const query = new URLSearchParams({ client_id: clientId, redirect_uri: `${url.origin}/auth/callback`, state: pending.state, code_challenge: challenge, code_challenge_method: 'S256', ...(pending.password ? { prompt: 'password' } : {}) });
    return redirect(`${authOrigin(env)}/authorize?${query}`, [cookie(PENDING, pack(pending), PENDING_SECONDS)]);
  }

  async function callback(request, env) {
    const url = new URL(request.url);
    const pending = unpack(readCookie(request, PENDING));
    const code = url.searchParams.get('code');
    // Only a sign-in this browser started here is accepted: otherwise someone could sign a person in as someone else.
    if (!pending?.state || url.searchParams.get('state') !== pending.state || !code) return page(400, 'Sign in again', 'That sign-in has expired or was not started here.', signInPath('/'), 'Sign in');
    const result = await service(env).exchange({ code, verifier: pending.verifier, redirectUri: `${url.origin}/auth/callback` });
    const next = localPath(pending.next);
    if (!result) return page(400, 'Sign-in did not work', 'Please try again.', signInPath(next), 'Sign in');
    // The "password" parameter can be edited out of the address, so check what actually happened.
    if (pending.password && !recent(result.user, RECENT_MINUTES)) return page(403, 'Password needed', 'This needs your password to be typed again.', signInPath(next, { password: true }), 'Type your password');
    return redirect(next, [cookie(SESSION, result.token, COOKIE_SECONDS), cookie(PENDING, '', 0)]);
  }

  async function signOut(request, env) {
    if (request.method !== 'POST') return page(405, 'Sign out', 'Use the sign out button.', '/', 'Back');
    if (!sameOrigin(request)) return page(403, 'Not signed out', 'That request came from somewhere unexpected.', '/', 'Back');
    const token = readCookie(request, SESSION);
    // Ends this browser's sign-in everywhere on pegasusesu.org.uk, not only in this tool.
    if (token) await service(env).signOut(token);
    return redirect('/', [cookie(SESSION, '', 0)]);
  }

  const recent = (user, minutes) => typeof user?.passwordAt === 'number' && user.passwordAt > Date.now() - minutes * MINUTE;

  /** Who is signing this request, asked afresh: { user } where user may be null; `clear` if the cookie is dead. */
  async function look(request, env) {
    const token = readCookie(request, SESSION);
    if (!token) return { user: null };
    const user = await service(env).session(token);
    return user ? { user } : { user: null, clear: cookie(SESSION, '', 0) };
  }

  const unavailable = (request) => (wantsPage(request)
    ? page(503, 'Sign-in unavailable', 'The sign-in service can’t be reached. Please try again shortly.', '/', 'Try again')
    : json(503, { error: 'The sign-in service can’t be reached.' }));

  const withCookie = (response, value) => { if (value) response.headers.append('Set-Cookie', value); return response; };

  /** The answer to give someone who may not carry on. */
  function turnAway(request, next, { status, error, password = false }) {
    const href = signInPath(next, { password });
    if (!wantsPage(request)) return json(status, { error, signIn: href });
    const canSignIn = status === 401 || password;
    // A page that was only being read can go straight there; a sent form can't be replayed, so say why.
    if (canSignIn && !changes(request)) return redirect(href);
    if (!canSignIn) return page(status, 'No access', error, '/', 'Back');
    return page(status, password ? 'Password needed' : 'Sign in needed', error, href, password ? 'Type your password' : 'Sign in');
  }

  /** Where to come back to: the page asked for, or for a form or API call, the page it came from. */
  function comeBack(request) {
    const url = new URL(request.url);
    if (!changes(request) && wantsPage(request)) return url.pathname + url.search;
    try {
      const from = new URL(request.headers.get('Referer'));
      return from.origin === url.origin ? from.pathname + from.search : '/';
    } catch { return '/'; }
  }

  /**
   * Use at the start of anything that needs a signed-in person. Returns { user } to carry on with,
   * or { response } to return instead. Requests that change something must come from this site.
   *
   * @param {object} [needs]
   * @param {boolean} [needs.leader]          a leader (needs.adult is the old name for the same thing)
   * @param {boolean} [needs.admin]           a leader with the admin role in this tool
   * @param {string} [needs.role]             holds this role in this tool
   * @param {number|true} [needs.recentPassword] typed their password in the last 10 minutes (or this many): for destructive actions
   */
  async function required(request, env, needs = {}) {
    if (changes(request) && !sameOrigin(request)) return { response: json(403, { error: 'That request came from somewhere unexpected.' }) };
    const minutes = needs.recentPassword === true ? RECENT_MINUTES : needs.recentPassword;
    if (minutes !== undefined && !(minutes >= RECENT_MINUTES)) throw new Error(`recentPassword is true or at least ${RECENT_MINUTES} minutes.`);
    let found;
    try { found = await look(request, env); } catch (e) {
      console.error(`Sign-in check failed: ${e?.message}`);
      // The cookie is kept: an outage shouldn't sign anyone out.
      return { response: unavailable(request) };
    }
    const next = comeBack(request);
    const stop = (answer) => ({ response: withCookie(turnAway(request, next, answer), found.clear) });
    const { user } = found;
    if (!user) return stop({ status: 401, error: 'Please sign in.' });
    if ((leadersOnly || needs.leader || needs.adult || needs.admin) && !isLeader(user)) return stop({ status: 403, error: 'This is only for leaders.' });
    if (needs.admin && !isAdmin(user)) return stop({ status: 403, error: 'This is only for administrators of this tool.' });
    if (needs.role && !user.roles.includes(needs.role)) return stop({ status: 403, error: 'You have not been given access to this.' });
    const within = minutes ?? (leadersOnly ? passwordHours * 60 : undefined);
    if (within !== undefined && !recent(user, within)) return stop({ status: 403, error: 'Type your password again to carry on.', password: true });
    return { user };
  }

  /**
   * Answers the sign-in addresses (/auth/signin, /auth/callback, /auth/signout, /auth/me), or returns
   * null so the tool carries on. Call it first in fetch().
   */
  async function handle(request, env) {
    const { pathname } = new URL(request.url);
    if (!pathname.startsWith('/auth/')) return null;
    try {
      if (pathname === '/auth/signin' && request.method === 'GET') return await begin(request, env);
      if (pathname === '/auth/callback' && request.method === 'GET') return await callback(request, env);
      if (pathname === '/auth/signout') return await signOut(request, env);
      if (pathname === '/auth/me' && request.method === 'GET') {
        const { user, clear } = await look(request, env);
        // `account` is where someone manages their account (account.js in the theme links to it).
        return withCookie(json(200, { user: user && { name: user.name, isLeader: isLeader(user), isAdult: isLeader(user), roles: user.roles, ...(user.osmRate ? { osmRate: user.osmRate } : {}) }, account: `${authOrigin(env)}/` }), clear);
      }
    } catch (e) {
      // The address can carry a sign-in code, so it is never logged.
      console.error(`Sign-in failed: ${e?.message}`);
      return unavailable(request);
    }
    return page(404, 'Not found', 'There is nothing here.', '/', 'Back');
  }

  return { handle, required, signInPath, isAdmin };
}
