# Signing in

One sign-in for the Pegasus ESU tools: [auth.pegasusesu.org.uk](https://auth.pegasusesu.org.uk). A tool's Worker uses
`pegasus-website-theme/signin`, which talks to it over a Cloudflare service binding.

## Add it to a tool

New tool: `npm run new -- <subdomain> "<Title>" --signin` does steps 3 to 6.

1. **Register the tool** in `auth`'s `src/clients.js` (who may use it, leaders only, roles) and deploy auth. Until then
   every sign-in is refused.
2. **Say what the tool keeps** in the Pegasus ESU privacy policy.
3. `wrangler.jsonc`:
   ```jsonc
   "services": [{ "binding": "AUTH", "service": "auth", "entrypoint": "AuthService", "props": { "app": "kit-hire" } }],
   "assets": { "directory": "./public", "binding": "ASSETS", "run_worker_first": ["/api/*", "/auth/*"] },
   "observability": { "enabled": true, "logs": { "enabled": true, "invocation_logs": false }, "traces": { "enabled": false } },
   "dev": { "port": 8790, "host": "localhost:8790", "inspector_port": 9231 }
   ```
4. `public/_headers`, and any headers the Worker puts on **pages**: `Referrer-Policy: same-origin`. Under `no-referrer`
   a browser sends `Origin: null` with forms, and they are refused.
5. In the Worker:
   ```js
   import { signIn } from 'pegasus-website-theme/signin';
   const auth = signIn({ clientId: 'kit-hire' });          // the same name as props.app

   export default {
     async fetch(request, env) {
       const handled = await auth.handle(request, env);    // /auth/signin, /callback, /signout, /me
       if (handled) return handled;
       …
       const { user, response } = await auth.required(request, env);
       if (response) return response;
   ```
6. `package.json`: `"dev": "wrangler dev --var AUTH_ORIGIN:http://localhost:8787"`.

The theme's shared tests check the binding, the logging and the headers.

## Asking for more

| `auth.required(request, env, …)` | Lets through |
| --- | --- |
| (nothing) | Anyone signed in whom auth allows into the tool |
| `{ leader: true }` | A leader (`adult: true` is the old name) |
| `{ admin: true }` | A leader with the `admin` role. **Use this for every admin page and admin API** |
| `{ role: 'viewer' }` | Someone with that role |
| `{ recentPassword: true }` | Someone who typed their password in the last 10 minutes. **Use for destructive actions** |

`signIn({ clientId, leadersOnly: true })` (`adultsOnly` is the old name) makes everything leaders-only and asks for the password again once it was typed
more than 12 hours ago (`passwordHours`), for shared devices. Someone who signs in by email link or Microsoft 365 is
asked to type their auth password, and to set one if they have none. A passkey counts the same as typing the password,
here and in `recentPassword`, so `passwordAt` is when either was last done.

It returns `{ user }` (`accountId`, `name`, `email`, `isLeader`, `isAdult` (the same answer), `roles`, `method`, `authTime`, `passwordAt`) or
`{ response }` to send back: a redirect to sign in for a page, or JSON `{ error, signIn }` with 401, 403 or 503 for
the page's own requests. Send the browser to `signIn` when it's there.

Store `accountId` to say whose something is. Don't key anything on the name or email: both can change.

## The account button

Its **Account settings** link adds `?from=<this tool's origin>`, so the account page can offer a button back. The sign-in
service only offers it for an address listed for the tool in its `src/clients.js`.

Every page of a tool with sign-in has it, last in the app bar:

```html
<div class="appbar-actions"><div class="appbar-account" id="appbar-account" data-admin="/admin" hidden></div></div>
…
<script type="module" src="/assets/theme/account.js"></script>
```

It asks the tool's `/auth/me`, so it shows who is signed in **to this tool**. Signed out it is a silhouette offering
sign in and account settings; signed in it shows initials, the name, account settings, **Admin** (only to leaders with
the `admin` role, and only where `data-admin` says where that is) and signing out of every tool. It replaces a tool's
own "signed in as" line and sign out button. In a tool without sign-in it stays hidden.

## Rules it keeps, and rules you keep

- `required` asks auth **every time**, so removing access works at once. Don't cache the answer.
- If auth can't be reached nobody gets in (503), and nobody is signed out.
- Any request that isn't GET, HEAD or OPTIONS must come from the tool's own pages (`Origin`). This is checked by
  `required`; use `sameOrigin(request)` on anything that changes something without signing in.
- **A static page is public** unless its path is in `run_worker_first` and the Worker calls `required` for it. Protect
  the data it loads.
- Call `required` for the pages and `/api/`, not for `/assets/*`.
- Sign in with a link to `auth.signInPath('/where')`; sign out with a form that POSTs to `/auth/signout`. Signing out
  signs that browser out of **every** Pegasus ESU tool.

## On a laptop

Run `npm run dev` in `../auth` (port 8787), then `npm run dev` in the tool (port 8790), in Chrome. Use Cloudflare's
Turnstile test keys in auth's `.dev.vars`; emails are written to files, and the console says where.
[examples/signin-app](examples/signin-app) is a small app to try it with.

## Leaders and parents

Nobody's age is asked or kept. A **leader** is someone with sections in OSM (checked at each OSM sign-in, good for 7 days), someone who
signs in with our Microsoft 365, or someone an administrator marked as a leader. Everyone else is a **parent**. Anything that used to need
"an adult" needs a leader: `needs.leader`, `leadersOnly`, `isLeader`. The old names still work, and `isAdult` is the same answer.
