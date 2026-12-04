// The parts every Pegasus ESU tool shares: app bar, footer, appearance switch, icons,
// and the account and address it deploys to.
import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { test } from 'node:test';
import worker from '../src/worker.js';

const root = new URL('../public/', import.meta.url);
const read = (path) => readFileSync(new URL(path, root), 'utf8');
const pages = readdirSync(root).filter((f) => f.endsWith('.html'));
const sprite = read('assets/icons.svg');
const { layout, focus } = JSON.parse(readFileSync(new URL('../theme.json', import.meta.url), 'utf8'));

for (const page of pages) {
  test(`${page} has the app bar, footer and appearance switch`, () => {
    const html = read(page);
    for (const part of ['class="appbar"', 'class="pegasus-foot"', 'class="theme-switch"', 'id="sitefoot-version"', '/assets/theme.js']) assert.ok(html.includes(part), part);
  });
  test(`${page} opens with a heading whose last word is purple, with the saved settings`, () => {
    const html = read(page);
    assert.match(html, /<h1[^>]*>(?:(?!<\/h1>)[^])*<span>[^]*?<\/h1>/);
    const tag = html.match(/<html\b[^>]*>/)[0];
    for (const want of [`data-layout="${layout}"`, `data-focus="${focus}"`]) assert.ok(tag.includes(want), `${want} (from theme.json)`);
  });
  test(`${page} only uses files that exist, and nothing inline`, () => {
    const html = read(page);
    for (const m of html.matchAll(/(?:src|href)="\/(assets\/[^"#?]+)/g)) assert.ok(existsSync(new URL(m[1], root)), m[1]);
    assert.doesNotMatch(html, /<script(?![^>]*\ssrc=)[^>]*>|<style[\s>]|\sstyle=|\son[a-z]+=/i);
  });
  test(`${page} only uses icons that are in the sprite`, () => {
    for (const m of read(page).matchAll(/icons\.svg#([a-z0-9-]+)/g)) assert.ok(sprite.includes(`id="${m[1]}"`), m[1]);
  });
}

test('deploys to the Pegasus ESU account on a pegasusesu.org.uk address', () => {
  const config = readFileSync(new URL('../wrangler.jsonc', import.meta.url), 'utf8');
  assert.match(config, /"account_id": "6670abe35f0ade989bbb17adeb7213e2"/);
  assert.match(config, /"pattern": "[a-z0-9-]+\.pegasusesu\.org\.uk", "custom_domain": true/);
});

test('/api/version says which release is running', async () => {
  const env = { CF_VERSION_METADATA: { id: 'abc', timestamp: '2026-01-01T00:00:00Z' } };
  const res = await worker.fetch(new Request('https://x.test/api/version'), env);
  const body = await res.json();
  assert.match(body.version, /^\d+\.\d+\.\d+/);
  assert.deepEqual(body.deployment, { id: 'abc', deployedAt: '2026-01-01T00:00:00Z' });
  assert.equal((await worker.fetch(new Request('https://x.test/api/nothing'), env)).status, 404);
});
