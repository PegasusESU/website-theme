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
- `public/assets/js/app.js`: the tool's code. `ui.js` has `h()`, `icon()` and `toast()`.
- `public/assets/app.css`: the tool's styles. `styles.css` and the other theme files are replaced by updates.
- `src/worker.js`: the API, under `/api/`.
- `public/privacy.html`: **fill in the bracketed parts before the first deploy.**

## Icons

[Lucide](https://lucide.dev/icons), from `public/assets/icons.svg`:

```html
<svg class="icon" aria-hidden="true"><use href="/assets/icons.svg#plus"/></svg>
```

For an icon that isn't in the sprite, add it in `website-theme` (see its README) and update the projects.

The Content-Security-Policy in `public/_headers` allows only this site's own files: no CDNs, inline scripts or
`style=""` attributes.

## Theme updates

When `website-theme` changes, this project is updated straight away, not when a bug turns up: in `website-theme` run
`npm run update -- --all`, then here `npm test`, check the pages, commit and deploy.
