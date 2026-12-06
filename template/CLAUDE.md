# {{TITLE}}

Made from the Pegasus ESU `website-theme` (see theme.json). Deploys to {{SUBDOMAIN}}.pegasusesu.org.uk on
Cloudflare account `6670abe35f0ade989bbb17adeb7213e2`.

- The look comes from the `pegasus-website-theme` dependency. **Take new versions straight away** (Dependabot's pull
  request, or `npm run update -- --all` in `../website-theme`), then test, commit and deploy.
- Don't edit `public/assets/theme/`: it is copied from the dependency and not committed. Change it in `website-theme`.
- This tool's styles go in `public/assets/app.css`.
- Keep the app bar, footer and appearance switch.
- Signing people in: use `pegasus-website-theme/signin`, never your own accounts
  ([SIGNIN.md](https://github.com/PegasusESU/website-theme/blob/main/SIGNIN.md)).
- **Before designing a page or part of one, choose from the theme's components:**
  [COMPONENTS.md](https://github.com/PegasusESU/website-theme/blob/main/COMPONENTS.md) (or
  `../website-theme/COMPONENTS.md`).
