// A small app that signs in using only the theme's module, for trying it against auth on a laptop
// (auth calls it "testapp"). In ../auth run `npm run dev`; then here:
//   ../../../auth/node_modules/.bin/wrangler dev
// Never deployed.
import { signIn } from '../../lib/signin.mjs';

const auth = signIn({ clientId: 'testapp' });
const esc = (v) => String(v).replace(/[&<>]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]));
const html = (body) => new Response(`<!doctype html><meta charset="utf-8"><title>Sign-in example</title><h1>Sign-in example</h1>${body}`, { headers: { 'Content-Type': 'text/html; charset=utf-8', 'Referrer-Policy': 'same-origin' } });
const button = (action, label) => `<form method="post" action="${action}"><button>${label}</button></form>`;

export default {
  async fetch(request, env) {
    const handled = await auth.handle(request, env);
    if (handled) return handled;
    const { pathname } = new URL(request.url);
    if (pathname === '/') return html('<p><a href="/members">Members page</a></p>');
    if (pathname === '/members') {
      const { user, response } = await auth.required(request, env);
      return response ?? html(`<p id="who">Signed in as ${esc(user.name)}</p>${button('/wipe', 'Delete everything (pretend)')}${button('/auth/signout', 'Sign out')}`);
    }
    if (pathname === '/wipe' && request.method === 'POST') {
      const { response } = await auth.required(request, env, { recentPassword: true });
      return response ?? html('<p id="done">Pretend deleted.</p><p><a href="/members">Back</a></p>');
    }
    return new Response('Not found', { status: 404 });
  },
};
