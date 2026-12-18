// The sign-in module against a stand-in for the sign-in service.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { localPath, signIn } from '../lib/signin.mjs';

const ORIGIN = 'https://kit-hire.pegasusesu.org.uk';
const auth = signIn({ clientId: 'kit-hire' });
const person = (extra = {}) => ({ accountId: 'acc_1', name: 'Sam', email: 'sam@example.org', isAdult: true, roles: [], method: 'password', authTime: Date.now(), passwordAt: Date.now(), ...extra });

/** A pretend service: `user` is who every session belongs to; `down` makes it unreachable. */
function service(user = person()) {
  const s = { user, down: false, calls: [], env: {} };
  const answer = (name, value) => async (...args) => { s.calls.push([name, ...args]); if (s.down) throw new Error('unreachable'); return value(); };
  s.env.AUTH = { exchange: answer('exchange', () => s.user && { token: 'tok', user: s.user }), session: answer('session', () => s.user), signOut: answer('signOut', () => undefined) };
  return s;
}
const req = (path, { method = 'GET', cookie, headers = {} } = {}) => new Request(ORIGIN + path, { method, headers: { ...(cookie ? { Cookie: cookie } : {}), ...headers } });
const page = { Accept: 'text/html' };
const SIGNED = '__Host-kit-hire_session=tok';
const cookies = (r) => r.headers.getSetCookie();

async function start(s, query = 'next=/loans%3Fa%3D1.2') {
  const r = await auth.handle(req(`/auth/signin?${query}`), s.env);
  return { r, to: new URL(r.headers.get('Location')), cookie: cookies(r)[0].split(';')[0] };
}

test('signing in goes to the service with PKCE, and keeps what it needs in a protected cookie', async () => {
  const { r, to } = await start(service());
  assert.equal(to.origin + to.pathname, 'https://auth.pegasusesu.org.uk/authorize');
  assert.equal(to.searchParams.get('client_id'), 'kit-hire');
  assert.equal(to.searchParams.get('redirect_uri'), `${ORIGIN}/auth/callback`);
  assert.equal(to.searchParams.get('code_challenge_method'), 'S256');
  assert.equal(to.searchParams.get('prompt'), null);
  assert.match(cookies(r)[0], /^__Host-kit-hire_signin=[\w-]+; Path=\/; Max-Age=600; HttpOnly; Secure; SameSite=Lax$/);
  const local = service();
  local.env.AUTH_ORIGIN = 'http://localhost:8787';
  assert.equal((await start(local)).to.origin, 'http://localhost:8787');
});

test('coming back with the right state signs in and returns to the page asked for', async () => {
  const s = service(), { to, cookie } = await start(s);
  const r = await auth.handle(req(`/auth/callback?code=c1&state=${to.searchParams.get('state')}`, { cookie }), s.env);
  assert.equal(r.status, 303);
  assert.equal(r.headers.get('Location'), '/loans?a=1.2');
  assert.ok(cookies(r).some((c) => c.startsWith('__Host-kit-hire_session=tok;')));
  assert.equal(s.calls[0][1].redirectUri, `${ORIGIN}/auth/callback`);
});

test('an unknown or missing state never reaches the service', async () => {
  const s = service(), { to, cookie } = await start(s);
  for (const [path, jar] of [[`/auth/callback?code=c1&state=wrong`, cookie], [`/auth/callback?code=c1&state=${to.searchParams.get('state')}`, ''], ['/auth/callback?code=c1&state=', cookie], [`/auth/callback?state=${to.searchParams.get('state')}`, cookie], ['/auth/callback?code=c1&state=x', '__Host-kit-hire_signin=rubbish!']]) {
    assert.equal((await auth.handle(req(path, { cookie: jar }), s.env)).status, 400, path);
  }
  assert.equal(s.calls.length, 0);
});

test('only a path on this site can be returned to', () => {
  for (const bad of ['https://evil.test/', '//evil.test', '/\\evil.test', 'loans', '', null, '/auth/signout', '/a\nb', '/' + 'x'.repeat(2000)]) assert.equal(localPath(bad), '/', String(bad));
  assert.equal(localPath('/loans?q=//x#y'), '/loans?q=//x#y');
});

test('who someone is, is asked on every request, and a dead session loses its cookie', async () => {
  const s = service();
  for (let i = 0; i < 2; i++) assert.equal((await auth.required(req('/api/x', { cookie: SIGNED }), s.env)).user.name, 'Sam');
  assert.equal(s.calls.length, 2);
  s.user = null;
  const { response } = await auth.required(req('/api/x', { cookie: SIGNED }), s.env);
  assert.equal(response.status, 401);
  assert.equal((await response.json()).signIn, '/auth/signin?next=%2F');
  assert.match(cookies(response)[0], /^__Host-kit-hire_session=; .*Max-Age=0/);
  const asPage = (await auth.required(req('/admin?x=1', { headers: page }), s.env)).response;
  assert.equal(asPage.status, 303);
  assert.equal(asPage.headers.get('Location'), '/auth/signin?next=%2Fadmin%3Fx%3D1');
});

test('if the service cannot be reached, nobody gets in and nobody is signed out', async () => {
  const s = service();
  s.down = true;
  const { response, user } = await auth.required(req('/api/x', { cookie: SIGNED }), s.env);
  assert.equal(user, undefined);
  assert.equal(response.status, 503);
  assert.deepEqual(cookies(response), []);
  assert.equal((await auth.handle(req('/auth/me', { cookie: SIGNED }), s.env)).status, 503);
});

test('a request that changes something must come from this site', async () => {
  const s = service();
  for (const headers of [{}, { Origin: 'null' }, { Origin: 'https://risks.pegasusesu.org.uk' }]) {
    assert.equal((await auth.required(req('/api/x', { method: 'POST', cookie: SIGNED, headers }), s.env)).response.status, 403);
    assert.equal((await auth.handle(req('/auth/signout', { method: 'POST', cookie: SIGNED, headers }), s.env)).status, 403);
  }
  assert.equal((await auth.handle(req('/auth/signout', { cookie: SIGNED }), s.env)).status, 405);
  assert.equal(s.calls.length, 0);
  const ok = await auth.handle(req('/auth/signout', { method: 'POST', cookie: SIGNED, headers: { Origin: ORIGIN } }), s.env);
  assert.equal(ok.status, 303);
  assert.deepEqual(s.calls, [['signOut', 'tok']]);
});

test('leaders, administrators and roles', async () => {
  const check = async (user, needs, who = auth) => (await who.required(req('/api/x', { cookie: SIGNED }), service(user).env, needs)).response?.status ?? 200;
  const young = person({ isAdult: false, roles: ['admin', 'viewer'] });
  assert.equal(await check(young, { adult: true }), 403);
  assert.equal(await check(young, { admin: true }), 403);
  assert.equal(await check(person(), { admin: true }), 403);
  assert.equal(await check(person({ roles: ['admin'] }), { admin: true }), 200);
  assert.equal(await check(young, { role: 'viewer' }), 200);
  assert.equal(await check(person(), { role: 'viewer' }), 403);
  assert.equal(await check(young, {}, signIn({ clientId: 'kit-hire', adultsOnly: true })), 403);
});

test('destructive actions, and old sessions on adults-only tools, need the password again', async () => {
  const old = person({ passwordAt: Date.now() - 13 * 3600000 }), never = person({ passwordAt: null, method: 'magic' });
  const adults = signIn({ clientId: 'kit-hire', adultsOnly: true });
  for (const user of [old, never]) {
    const r = (await adults.required(req('/admin', { cookie: SIGNED, headers: page }), service(user).env)).response;
    assert.equal(r.headers.get('Location'), '/auth/signin?next=%2Fadmin&password=1');
  }
  assert.ok((await adults.required(req('/admin', { cookie: SIGNED }), service(person({ passwordAt: Date.now() - 3600000 })).env)).user);
  const hourOld = service(person({ passwordAt: Date.now() - 3600000 }));
  const post = (await auth.required(req('/api/wipe', { method: 'POST', cookie: SIGNED, headers: { Origin: ORIGIN, Referer: `${ORIGIN}/loans` } }), hourOld.env, { recentPassword: true })).response;
  assert.equal(post.status, 403);
  assert.equal((await post.json()).signIn, '/auth/signin?next=%2Floans&password=1');
  await assert.rejects(auth.required(req('/x'), hourOld.env, { recentPassword: 5 }), /at least 10/);
});

test('asking for the password is checked on return, not taken from the address', async () => {
  const s = service(person({ passwordAt: Date.now() - 3600000 }));
  const { to, cookie } = await start(s, 'next=/x&password=1');
  assert.equal(to.searchParams.get('prompt'), 'password');
  const r = await auth.handle(req(`/auth/callback?code=c&state=${to.searchParams.get('state')}`, { cookie }), s.env);
  assert.equal(r.status, 403);
  assert.deepEqual(cookies(r), []);
});

test('/auth/me tells the page only what it needs, and other paths are left to the tool', async () => {
  const s = service();
  assert.deepEqual(await (await auth.handle(req('/auth/me', { cookie: SIGNED }), s.env)).json(), { user: { name: 'Sam', isLeader: true, isAdult: true, roles: [] }, account: 'https://auth.pegasusesu.org.uk/' });
  assert.deepEqual(await (await auth.handle(req('/auth/me'), s.env)).json(), { user: null, account: 'https://auth.pegasusesu.org.uk/' });
  assert.equal((await (await auth.handle(req('/auth/me'), { ...s.env, AUTH_ORIGIN: 'http://localhost:8787' })).json()).account, 'http://localhost:8787/');
  assert.equal(await auth.handle(req('/api/x'), s.env), null);
  assert.equal((await auth.handle(req('/auth/nothing'), s.env)).status, 404);
  assert.throws(() => signIn({}), /clientId/);
});

test('leader is the new name, adult the old one, and isLeader wins when both are sent', async () => {
  const auth = signIn({ clientId: 'kit-hire' });
  const check = async (user, needs) => (await auth.required(req('/admin', { cookie: SIGNED }), service(user).env, needs)).response?.status ?? 200;
  assert.equal(await check(person({ isLeader: true, isAdult: true }), { leader: true }), 200);
  assert.equal(await check(person({ isLeader: false, isAdult: false }), { leader: true }), 403);
  assert.equal(await check(person({ isAdult: true }), { leader: true }), 200, 'a sign-in service that only says isAdult');
  assert.equal(await check(person({ isLeader: false, isAdult: true }), { adult: true }), 403, 'isLeader wins');
  assert.equal(await check(person({ isLeader: false, roles: ['admin'] }), { admin: true }), 403);
  assert.equal(await check(person({ isLeader: true, roles: ['admin'] }), { admin: true }), 200);
});
