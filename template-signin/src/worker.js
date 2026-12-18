// Static files come from public/ (with the headers in public/_headers). The Worker only runs for
// /api/* and /auth/* (see run_worker_first in wrangler.jsonc), so a static page is public unless its
// path is listed there too: protect what the page loads from /api/.
import { signIn } from 'pegasus-website-theme/signin';
import pkg from '../package.json' with { type: 'json' };

const auth = signIn({ clientId: '{{WORKER}}' });

const HEADERS = {
  'Cache-Control': 'no-store',
  'Content-Security-Policy': "default-src 'none'; frame-ancestors 'none'",
  'X-Content-Type-Options': 'nosniff',
  'Referrer-Policy': 'no-referrer',
  'Strict-Transport-Security': 'max-age=31536000',
};
const json = (status, body) => Response.json(body, { status, headers: HEADERS });

export default {
  async fetch(request, env) {
    const handled = await auth.handle(request, env);
    if (handled) return handled;
    const { pathname } = new URL(request.url);
    // Which release is running, for the footer: the package version, plus the
    // Cloudflare deployment id and time when it's running there.
    if (pathname === '/api/version' && request.method === 'GET') {
      const build = env.CF_VERSION_METADATA;
      return json(200, { version: pkg.version, deployment: build?.id ? { id: build.id, deployedAt: build.timestamp || null } : null });
    }
    // An example of something only signed-in people may have. See SIGNIN.md for leaders, admins and roles.
    if (pathname === '/api/hello') {
      const { user, response } = await auth.required(request, env);
      return response ?? json(200, { hello: user.name });
    }
    if (pathname.startsWith('/api/')) return json(404, { error: 'Not found' });
    return env.ASSETS.fetch(request);
  },
};
