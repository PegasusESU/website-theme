// The checks every Pegasus ESU tool shares: app bar, footer, appearance switch, headings, icons,
// and the account and address it deploys to. A project runs them from test/theme.test.js:
//
//   import { shellTests } from 'pegasus-website-theme/shell-test';
//   shellTests(new URL('..', import.meta.url));
import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { join, relative } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { settings } from './settings.mjs';
import { THEME_DIR, VERSION_JS } from './sync.mjs';

const files = (dir) => readdirSync(dir, { recursive: true, withFileTypes: true })
  .filter((f) => f.isFile() && f.name !== '.DS_Store').map((f) => relative(dir, join(f.parentPath, f.name)));

/** wrangler.jsonc: JSON with comments. Strings (which may contain //) are kept. */
const readJsonc = (file) => JSON.parse(readFileSync(file, 'utf8').replace(/("(?:\\.|[^"\\])*")|\/\/[^\n]*|\/\*[^]*?\*\//g, (m, string) => string || '').replace(/,(\s*[}\]])/g, '$1'));

export function shellTests(projectUrl) {
  const project = fileURLToPath(projectUrl);
  const root = new URL('public/', projectUrl);
  const read = (path) => readFileSync(new URL(path, root), 'utf8');
  const pages = readdirSync(root).filter((f) => f.endsWith('.html'));

  test('public/assets/theme matches the installed theme (npm install, or npx pegasus-theme)', () => {
    const copy = join(project, 'public', 'assets', 'theme');
    assert.ok(existsSync(copy), 'the theme has not been copied in');
    assert.equal(existsSync(join(copy, 'version.js')) && readFileSync(join(copy, 'version.js'), 'utf8'), VERSION_JS, 'version.js');
    for (const f of files(THEME_DIR)) assert.ok(existsSync(join(copy, f)) && readFileSync(join(copy, f)).equals(readFileSync(join(THEME_DIR, f))), f);
  });

  for (const page of pages) {
    test(`${page} has the app bar, footer and appearance switch`, () => {
      const html = read(page);
      // A landing page (<body class="landing">) has its own header, .landing-bar, instead of the app bar.
      const bar = /<body[^>]*class="landing"/.test(html) ? 'class="landing-bar"' : 'class="appbar"';
      for (const part of [bar, 'class="pegasus-foot"', 'class="theme-switch"', 'id="sitefoot-version"', '/assets/theme/theme.js', '/assets/theme/footer.js', '/assets/theme/styles.css']) assert.ok(html.includes(part), part);
    });
    // Headings built by scripts use pageHead() from the theme's ui.js, which follows the same rule.
    test(`${page} has the saved settings, and a purple last word only on headings of two words or more`, () => {
      const html = read(page);
      const { layout, focus } = settings(project);
      const tag = html.match(/<html\b[^>]*>/)[0];
      for (const want of [`data-layout="${layout}"`, `data-focus="${focus}"`]) assert.ok(tag.includes(want), `${want} (from theme.json)`);
      for (const [, inner] of html.matchAll(/class="page-head"[^]*?<h1[^>]*>([^]*?)<\/h1>/g)) {
        const words = inner.replace(/<[^>]+>/g, '').split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length;
        assert.equal(inner.includes('<span>'), words > 1, inner);
      }
    });
    test(`${page} only uses files that exist, and nothing inline`, () => {
      const html = read(page);
      for (const m of html.matchAll(/(?:src|href)="\/(assets\/[^"#?]+)/g)) assert.ok(existsSync(new URL(m[1], root)), m[1]);
      assert.doesNotMatch(html, /<script(?![^>]*\ssrc=)[^>]*>|<style[\s>]|\sstyle=|\son[a-z]+=/i);
    });
    test(`${page} only uses icons that are in the sprite`, () => {
      const sprite = readFileSync(join(THEME_DIR, 'icons.svg'), 'utf8');
      for (const m of read(page).matchAll(/theme\/icons\.svg#([a-z0-9-]+)/g)) assert.ok(sprite.includes(`id="${m[1]}"`), m[1]);
    });
  }

  test('deploys to the Pegasus ESU account on a pegasusesu.org.uk address', () => {
    const config = readFileSync(join(project, 'wrangler.jsonc'), 'utf8');
    assert.match(config, /"account_id": "6670abe35f0ade989bbb17adeb7213e2"/);
    assert.match(config, /"pattern": "[a-z0-9-]+\.pegasusesu\.org\.uk", "custom_domain": true/);
  });

  test('Dependabot watches npm, so a new theme version arrives by itself', () => {
    assert.match(readFileSync(join(project, '.github', 'dependabot.yml'), 'utf8'), /package-ecosystem: npm/);
  });

  const wrangler = existsSync(join(project, 'wrangler.jsonc')) ? readJsonc(join(project, 'wrangler.jsonc')) : {};
  const binding = wrangler.services?.find((s) => s.service === 'auth');
  // Only for tools that use the Pegasus ESU sign-in (SIGNIN.md).
  if (binding) {
    test('sign-in: the binding names this tool, and the Worker answers /auth/*', () => {
      assert.equal(binding.binding, 'AUTH');
      assert.equal(binding.entrypoint, 'AuthService');
      assert.ok(binding.props?.app, 'props.app');
      const source = files(join(project, 'src')).map((f) => readFileSync(join(project, 'src', f), 'utf8')).join('\n');
      assert.ok(new RegExp(`clientId:\\s*['"]${binding.props.app}['"]`).test(source), `signIn({ clientId: '${binding.props.app}' }) must match props.app`);
      const first = wrangler.assets?.run_worker_first;
      assert.ok(first === undefined || first === true || first.includes('/auth/*') || first.includes('/*'), 'run_worker_first needs "/auth/*"');
    });
    test('sign-in: addresses carrying a sign-in code are not logged', () => {
      if (!wrangler.observability?.enabled) return;
      assert.equal(wrangler.observability.logs?.invocation_logs, false, 'observability.logs.invocation_logs');
      assert.notEqual(wrangler.observability.traces?.enabled, true, 'observability.traces');
    });
    test('sign-in: pages send their origin with forms', () => {
      const file = new URL('_headers', root);
      if (existsSync(file)) assert.doesNotMatch(readFileSync(file, 'utf8'), /^\s*Referrer-Policy:\s*no-referrer\s*$/im, 'use same-origin: under no-referrer a form arrives with "Origin: null" and is refused');
    });
  }

  test('/api/version says which release is running', async () => {
    const { default: worker } = await import(new URL('src/worker.js', projectUrl).href);
    const env = { CF_VERSION_METADATA: { id: 'abc', timestamp: '2026-01-01T00:00:00Z' } };
    const body = await (await worker.fetch(new Request('https://x.test/api/version'), env)).json();
    assert.match(body.version, /^\d+\.\d+\.\d+/);
    assert.deepEqual(body.deployment, { id: 'abc', deployedAt: '2026-01-01T00:00:00Z' });
  });
}
