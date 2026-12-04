# website-theme

The shared look of every Pegasus ESU tool, and the starter new ones are made from. See README.md.

- New Pegasus ESU projects are made with `npm run new -- <subdomain> "<Title>"`; don't copy an older project.
- Every project uses Cloudflare account `6670abe35f0ade989bbb17adeb7213e2` and the domain `pegasusesu.org.uk`.
- **After any theme change, update every project that uses it straight away** (`npm run update -- --all`, then test,
  commit and deploy each). Never leave a project on an old theme until a bug shows up.
- Shared styles and scripts are changed here, never in a project's copy.
- Keep the Content-Security-Policy working: no CDNs, inline scripts or `style=""` attributes.
- Run `npm test` before committing.
