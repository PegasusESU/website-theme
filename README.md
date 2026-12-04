# Pegasus ESU website theme

The starter every new Pegasus ESU tool begins from: a Cloudflare Worker with the purple app bar, the Pegasus ESU
footer, light, dark and auto appearance, the Cabin font, [Lucide](https://lucide.dev/icons) icons and a version line.

## Start a project

```bash
npm install
npm run new -- kit-hire "Kit hire" --description "Borrow and return unit kit."
```

That makes `../kit-hire`, which deploys to **kit-hire.pegasusesu.org.uk**. It refuses a subdomain or Worker name
that a folder beside this one already uses. (It can't see Workers that aren't checked out here.)

| Fixed | Changes per project |
| --- | --- |
| Cloudflare account (`account_id` in `wrangler.jsonc`) | Subdomain and Worker name |
| Domain `pegasusesu.org.uk` | Title, short name, description |
| Header, footer, appearance switch, styles, icons, security headers | The page contents, `app.css`, `app.js`, the API, the app icon |

## Projects update straight away

**When the theme changes, every project that uses it is updated in the same piece of work.** Don't wait for a bug to
turn up in a project.

```bash
npm test
# commit the theme change, then:
npm run update -- --all
```

Then in each updated project: `npm test`, check the pages in light and dark, commit and deploy.

`update` replaces the theme's own files (`THEME_FILES` in `scripts/theme.mjs`): styles, `theme.js`, `footer.js`,
`ui.js`, icons, fonts, logos, the shared tests and the Dependabot config. It skips a project with uncommitted changes.
`theme.json` in each project records the version and commit it has.

It doesn't touch files a project makes its own: the HTML pages, `_headers`, `src/`, `wrangler.jsonc`, `package.json`.
If a change here affects those (such as the header or footer markup), make the same change in each project by hand.

## Dependabot

Checks daily, here (Lucide, and the wrangler version new projects start with) and in each project. After merging a
Lucide update here: `npm install && npm run icons && npm test`, commit, then update the projects.

## Icons

Add the name to `ICONS` in `scripts/build-icons.mjs`, run `npm run icons`, commit, then `npm run update -- --all`.

## Look it over

`npm run preview` serves every part of the theme at http://localhost:8788.

## Licences

Lucide: ISC (`template/public/assets/icons.LICENSE`). Cabin: SIL Open Font License
(`template/public/assets/fonts/OFL.txt`).
