# website-theme

The shared look of every Pegasus ESU tool, installed as the npm package `pegasus-website-theme`, and the starter new
ones are made from. See README.md.

- **Designing a page or part of one: choose from COMPONENTS.md first**, and add new shared components to it.
- **Moving an existing project onto the theme: follow MIGRATING.md**, including how the work is run and approved.

- **Signing people in: SIGNIN.md** (`lib/signin.mjs`, which must use Web APIs only).
- New Pegasus ESU projects are made with `npm run new -- <subdomain> "<Title>"`; don't copy an older project.
- Every project uses Cloudflare account `6670abe35f0ade989bbb17adeb7213e2` and the domain `pegasusesu.org.uk`.
- Projects depend on a version tag of this repository. Release a change by raising the version (here and in
  `template/package.json`), committing, tagging `v<version>` and pushing both.
- **After a release, update every project straight away** (`npm run update -- --all`, then test, commit and deploy
  each). Dependabot is the safety net, not the plan.
- Shared files live in `theme/` and are changed here, never in a project's `public/assets/theme/`.
- Keep the Content-Security-Policy working: no CDNs, inline scripts or `style=""` attributes.
- Run `npm test` before committing.
