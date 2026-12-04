# Moving an existing project onto the theme

For a project that has its own copy of the look. (New projects: `npm run new`, see README.md.) What to use for each
part of a page is in COMPONENTS.md.

## How the work is run

1. Work in a git worktree on a branch. **Push, tag and deploy nothing until the owner approves.**
2. Use made-up data in the local dev server for every screenshot. Never copy live data.
3. Keep screenshots and comparisons in `website-theme/screenshots/<project>/`, which git ignores.
4. Show the owner before and after screenshots of the main pages, including admin settings, lists, editing and
   viewing, on desktop and phone in light and dark, plus a comparison of the old and new code.
5. Where the old design has something the theme lacks, suggest adding it to the theme.
6. Publish only what the owner approves, in the order under "Release".

## Set up

- [ ] `package.json`: add `"pegasus-website-theme": "github:PegasusESU/website-theme#v<version>"` to
      `devDependencies`, and the scripts `postinstall`, `predev`, `pretest`, `predeploy`: `pegasus-theme`. Any other
      script that reads `public/assets/theme/` (such as one making a sample PDF) needs `pegasus-theme &&` in front.
- [ ] Copy from `template/`: `theme.json`, `.github/dependabot.yml`, `test/theme.test.js`. Set the layout in
      `theme.json`. Add `public/assets/theme/` to `.gitignore`.
- [ ] `wrangler.jsonc`: `account_id` `6670abe35f0ade989bbb17adeb7213e2`, a `custom_domain` route on
      `pegasusesu.org.uk`, and the `version_metadata` binding. The Worker answers `/api/version` (see
      `template/src/worker.js`).
- [ ] While the theme version you need isn't tagged yet, install it by hand: `npm pack` in `website-theme`, extract
      into the project's `node_modules/pegasus-website-theme` (`--strip-components=1`), `chmod +x lib/sync.mjs` there
      and link it as `node_modules/.bin/pegasus-theme`. **Never commit a lockfile that points at `file:` or a tarball.**

## Convert

- [ ] Delete the project's copies of the theme: stylesheet, appearance script, icons, Cabin fonts, Pegasus ESU logos.
      Keep its own fonts and images.
- [ ] Keep only the project's own rules in `public/assets/app.css`.
- [ ] Update every path to `/assets/theme/…`: pages, scripts that `fetch` a file, the Worker (logos in documents),
      PDF scripts, test helpers and tests, and the service worker's list of files.
- [ ] Pages: the app bar, footer, appearance switch, `<span class="sitefoot-version" id="sitefoot-version">` and
      `/assets/theme/footer.js`. Remove the project's own version-line code.
- [ ] Replace its own menus, save bar, side navigation, dialogs and form helpers with the theme's.
- [ ] Rename classes to the theme's, and replace typed symbols with Lucide icons. Headings follow the page-opening
      rule.
- [ ] Anything saved in the browser under an old name (the light or dark choice, a cached version): move it across in
      a small script loaded before `theme.js`.

## Offline projects (with a service worker)

- [ ] `importScripts('/assets/theme/version.js')` and put `self.THEME_VERSION` in the cache name, so a new theme
      replaces the saved copy. List `version.js` and every theme file the pages use.
- [ ] To show the version line offline, add `data-keep` to `#sitefoot-version`, and say in the privacy policy that
      it's kept in the browser. Without `data-keep` nothing is stored.
- [ ] Expect existing users to see one half-updated page after the release if scripts are served from the saved copy
      first: old scripts on new styles. Run the upgrade check and tell the owner.

## Check

Run these from `website-theme`. `<project>` is the worktree, `<out>` is `screenshots/<project>`.

| Command | What it does |
| --- | --- |
| `npm run shots -- <config.mjs> <out>/before` | Screenshots of the old version (run its dev server first) |
| `npm run shots -- <config.mjs> <out>/after` | The same for the new version; reports console errors and sideways scrolling |
| `npm run compare -- <out> <config.mjs>` | `compare.html`, before beside after |
| `npm run classes -- <project> [--css <old stylesheets>]` | Classes that lost their styles but are still named in code |
| `npm run code-compare -- <project> <out> [--notes notes.md]` | Line counts, side-by-side differences and a patch |
| `npm run upgrade-check -- <project> <out>/upgrade --config <config.mjs>` | An existing user's browser going from old to new, then offline |

An `act` step written for the new design can fail on the old version: `compare.html` then shows "(no before
screenshot)" and `shots` exits with an error. That's expected.

The screenshot config lists the project's pages. Copy `examples/migrate/risks/shots.config.mjs`; `seed.mjs` beside it
shows how to make made-up data through the local API. A page that needs a different signed-in person (such as a review
link) needs a second run with that `DEV_USER_EMAIL`. The tools use the Chrome on this computer; run `npm install` in
`website-theme` first. They take `--old` where the old version isn't `origin/main`.

Also:

- [ ] `npm test`, and `node --check` on scripts the tests don't load (a syntax error in a page script can pass tests).
- [ ] Open the screenshots and look at them.
- [ ] Have a review of the whole diff looking for lost behaviour.
- [ ] `--notes`: write what behaviour moved into the theme and what didn't change.

## Release

Only with the owner's approval.

1. If the theme changed: raise its version, commit, tag and push (README.md, "Release a change"). Fetch first.
2. In each project: `npm install` from the real tag, check the lockfile resolves to a GitHub commit, `npm test`.
3. Prove a fresh clone works without SSH keys: `GIT_SSH_COMMAND=false npm ci` in a new clone.
4. Raise the project's version and the service worker's cache name, add any "What's new" note, and show the owner
   the wording.
5. Find out whether pushing deploys: look for a "Workers Builds" check on the last commit of `main`
   (`gh api repos/<owner>/<repo>/commits/main/check-runs`). **If it does, pushing or merging to `main` is a release,
   including Dependabot's pull requests.** `risks` does.
6. Apply database changes (`npm run migrate`, where the project has it), merge, push, and deploy if pushing didn't.
7. Check the live site: `/api/version`, signed-out pages in light and dark and on a phone, offline if it works
   offline. Ask the owner to check signed-in pages. Cloudflare may add its own inline script, which the
   Content-Security-Policy blocks: that console error is not from the theme.
8. Move every other project to the new theme version too (`npm run update -- --all`).
