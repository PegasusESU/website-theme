# {{TITLE}}

{{DESCRIPTION}}

**https://{{SUBDOMAIN}}.pegasusesu.org.uk**, a Cloudflare Worker made from the Pegasus ESU `website-theme` starter.

```bash
npm install
npm run dev       # http://localhost:8787
npm test
npm run deploy    # publishes to {{SUBDOMAIN}}.pegasusesu.org.uk
```

## Where things go

- `public/index.html`: the page. Keep the app bar, footer, and the heading and description at the top (an eyebrow above them is optional).
- `theme.json`: the saved layout (`desktop` or `mobile`) and heading focus (`on` or `off`); see `website-theme`.
- `public/assets/js/app.js`: the tool's code. The theme gives `h()`, `icon()`, `pageHead()`, dialogs and form fields
  (`/assets/theme/ui.js`), and menus, a save bar and side navigation (`/assets/theme/patterns.js`).
- `public/assets/app.css`: the tool's styles.
- `public/assets/theme/`: copied from the theme dependency. Don't edit it; it isn't committed.
- `src/worker.js`: the API, under `/api/`.
- `public/privacy.html`: **fill in the bracketed parts before the first deploy.**

## Design

Choose design elements from the theme's
[COMPONENTS.md](https://github.com/PegasusESU/website-theme/blob/main/COMPONENTS.md).

## Icons

[Lucide](https://lucide.dev/icons), from the theme's sprite:

```html
<svg class="icon" aria-hidden="true"><use href="/assets/theme/icons.svg#plus"/></svg>
```

For an icon that isn't in the sprite, add it in `website-theme` and release a new version.

The Content-Security-Policy in `public/_headers` allows only this site's own files: no CDNs, inline scripts or
`style=""` attributes.

## Theme updates

The theme is the `pegasus-website-theme` dependency in `package.json`, pinned to a version. When there's a new one,
take it straight away, not when a bug turns up: merge Dependabot's pull request (or run `npm run update -- --all` in
`website-theme`), then `npm install`, `npm test`, check the pages, commit and deploy.
