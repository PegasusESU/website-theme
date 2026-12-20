# Pegasus ESU website theme

The shared look of every Pegasus ESU tool, installed from this repository as the npm package
`pegasus-website-theme`, and the starter every new Pegasus ESU tool begins from: a Cloudflare Worker with the purple app bar, the Pegasus ESU
footer (the logo links to the tools page), light, dark and auto appearance, the Cabin font, [Lucide](https://lucide.dev/icons) icons and a version line for administrators.

## Start a project

```bash
npm install
npm run new -- kit-hire "Kit hire" --layout mobile --eyebrow "For Explorers" --description "Borrow and return unit kit."
```

Add `--signin` for a tool people sign in to ([SIGNIN.md](SIGNIN.md)).

That makes `../kit-hire`, which deploys to **kit-hire.pegasusesu.org.uk**. It refuses a subdomain or Worker name
that a folder beside this one already uses. (It can't see Workers that aren't checked out here.)

| Fixed | Changes per project |
| --- | --- |
| Cloudflare account (`account_id` in `wrangler.jsonc`) | Subdomain and Worker name |
| Domain `pegasusesu.org.uk` | Title, short name, eyebrow, description, layout, focus |
| Header, footer, appearance switch, styles, icons, security headers | The page contents, `app.css`, `app.js`, the API, the app icon |

## Guides

| File | For |
| --- | --- |
| [COMPONENTS.md](COMPONENTS.md) | Choosing design elements: what to use when |
| [SIGNIN.md](SIGNIN.md) | Signing people in with auth.pegasusesu.org.uk |
| [MIGRATING.md](MIGRATING.md) | Moving an existing project onto the theme, with the checking tools and how a release is run |

## Page opening and layout

Every page opens with a large heading, its last word in purple (unless `--focus off`), and a description. An eyebrow above the heading is
optional (`--eyebrow`; leave it out for none):

```html
<div class="page-head"><div>
  <p class="eyebrow">For Explorers</p>
  <h1>Kit <span>hire</span></h1>
  <p class="lede">Borrow and return unit kit.</p>
</div></div>
```

`--layout` is saved in the project's `theme.json`:

| Layout | Page width | For |
| --- | --- | --- |
| `desktop` (default) | 1120px | Dashboards, tables, editors |
| `mobile` | 608px | Forms mostly filled in on phones |

`--focus on` (default) makes the heading's last word purple; `--focus off` gives it the same colour as the rest of the
heading. Keep the `<span>` either way. A one-word heading has no `<span>` and stays the heading colour.

Both are saved in the project's `theme.json`. To change one, edit that file and run `npx pegasus-theme` there. Pages
a Worker builds itself need `data-layout` and `data-focus` set on their `<html>` tag by hand.

## Light, dark or auto

The choice is shared by every tool: `theme.js` keeps it in a `pegasus-theme` cookie on `pegasusesu.org.uk` (on
localhost, for that address only). A project doesn't need to save it, and its privacy wording shouldn't say it sets no
cookies.

## Name by address

Write pages as "Pegasus ESU". On `1ststratton.org.uk` and its subdomains, `theme.js` shows "1st Stratton" instead, in
the title, the text (including what scripts add) and `title`, `aria-label`, `alt`, `placeholder` and `content`
attributes. Legal text (`.legal-page`, so privacy policies keep naming who runs the tool), anything marked
`data-brand-keep` and form fields are left as written. A project has to be served on
the 1st Stratton address too (a route in its `wrangler.jsonc`); the footer's link to the tools page goes to
`tools.1ststratton.org.uk`; the Pegasus ESU logo from `img/` is swapped for the Scouts 1st Stratton one, purple or white.

## Option cards

Large tappable choices that tint when picked. Use `type="radio"` for one choice, `type="checkbox"` for several; no
JavaScript is needed.

```html
<fieldset class="options">
  <legend class="field-label">Main meal</legend>
  <label class="option"><input type="radio" name="main" value="carvery"><span>Carvery</span></label>
  <label class="option"><input type="radio" name="main" value="veg"><span>Vegetarian option</span></label>
</fieldset>
```

## Scripts for pages built in JavaScript

From `/assets/theme/ui.js`: `h`, `put`, `append`, `icon`, `pageHead`, `field`, `chips`, `input`, `textarea`, `select`,
`dialog`, `confirmDialog`, `toast`. From `/assets/theme/patterns.js`:

| Pattern | Use |
| --- | --- |
| `menu(label, items)` | A button with a dropdown list of actions |
| `saveBar()` | A bar along the bottom while there is something to save or publish: `.el`, `.show(message, ...buttons)`, `.hide()` |
| `sideNav(parts, current, go)` | A page's parts down the side, pills on a phone: put it in `.side-layout > .side-nav`, content in `.side-main` |

## How a project gets the theme

The theme is a dependency, pinned to a version tag:

```json
"devDependencies": { "pegasus-website-theme": "github:PegasusESU/website-theme#v1.7.0" }
```

The `pegasus-theme` command copies it into `public/assets/theme/` and puts the `theme.json` settings on each page.
Projects run it after `npm install` and before `dev`, `test` and `deploy`. That folder is not committed, so changing the
version in `package.json` is the whole update. The files that stay the project's own are its pages, `app.css`,
`app.js`, `src/`, `_headers` and `wrangler.jsonc`.

| What the package gives | Where it lands |
| --- | --- |
| `styles.css`, `theme.js`, `footer.js`, `ui.js`, `patterns.js` | `/assets/theme/` |
| `icons.svg` (Lucide), `fonts/` (Cabin), `img/` (Pegasus ESU and 1st Stratton logos) | `/assets/theme/` |
| `version.js` (written by `pegasus-theme`) | `/assets/theme/`: `THEME_VERSION`, for a service worker's cache name |
| `pegasus-website-theme/shell-test` | the checks a project runs from `test/theme.test.js` |
| `pegasus-website-theme/signin` | signing in, for a Worker ([SIGNIN.md](SIGNIN.md)) |

## Release a change

1. Make the change, `npm test`, and look it over with `npm run preview`.
2. Raise `version` in `package.json`, and the tag in `template/package.json` to match. Commit.
3. `git tag v<version> && git push origin main v<version>` (some projects deploy on push: see MIGRATING.md)
4. **Update every project straight away**: `npm run update -- --all`, then in each: `npm test`, check the pages in
   light and dark, commit and deploy. Don't wait for a bug to turn up.

Dependabot checks each project daily and opens a pull request for a new version, which catches any project the step
above missed (for instance one not checked out on this computer). If a change affects files a project owns (such as
the header or footer markup), make that change in each project by hand.

## Icons

Add the name to `ICONS` in `scripts/build-icons.mjs`, run `npm run icons`, then release. Dependabot also checks Lucide
daily here: after merging its update, `npm install && npm run icons && npm test`, then release.

## Look it over

`npm run preview` serves every part of the theme at http://localhost:8788.

## Licences

Lucide: ISC (`theme/icons.LICENSE`). Cabin: SIL Open Font License (`theme/fonts/OFL.txt`).

## Cloudflare bot detection and the Content-Security-Policy

Cloudflare injects an inline script into HTML pages (JavaScript Detections; Bot Fight Mode turns it on and it can't be switched
off), and the tools' strict `script-src 'self'` blocks it, which shows as a console error. Cloudflare's fix is a nonce in the policy
that it finds in the response header. `pegasus-website-theme/csp` does that: `withScriptNonce(response)` adds a random nonce to
`script-src` of every HTML response, nothing else in the policy changes, and `unsafe-inline` is never added.

In a tool's Worker, for pages served from `public/` (needs `"run_worker_first": true` under `assets` in `wrangler.jsonc`, so the Worker
sees page requests):

```js
import { withScriptNonce } from 'pegasus-website-theme/csp';
// ...
return withScriptNonce(await env.ASSETS.fetch(request));
```
