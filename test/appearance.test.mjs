// The light, dark or auto choice (theme/theme.js): one cookie for every tool on pegasusesu.org.uk.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import vm from 'node:vm';

const script = readFileSync(new URL('../theme/theme.js', import.meta.url), 'utf8');

/** One page load. `jar` and `storage` carry over between loads, as in a browser. */
function load({ host = 'risks.pegasusesu.org.uk', protocol = 'https:', jar = {}, storage = {}, blocked = false, dark = false } = {}) {
  const written = [], on = {};
  let theme;
  const listen = (type, fn) => { (on[type] ||= []).push(fn); };
  const document = {
    documentElement: { setAttribute: (_, value) => { theme = value; } },
    querySelector: () => null,
    querySelectorAll: () => [],
    addEventListener: listen,
    get cookie() { return Object.entries(jar).map(([k, v]) => `${k}=${v}`).join('; '); },
    set cookie(line) {
      written.push(line);
      const [name, value] = line.split(';')[0].split('=');
      if (!blocked) jar[name] = value;
    },
  };
  const localStorage = {
    getItem: (k) => storage[k] ?? null,
    setItem: (k, v) => { storage[k] = v; },
    removeItem: (k) => { delete storage[k]; },
  };
  const window = { matchMedia: () => ({ matches: dark, addEventListener() {} }), addEventListener: listen };
  vm.runInNewContext(script, { document, window, localStorage, location: { hostname: host, protocol } });
  const fire = (type, event = {}) => (on[type] || []).forEach((fn) => fn(event));
  return { jar, storage, written, theme: () => theme, fire, pick: (value) => fire('change', { target: { name: 'theme', value } }) };
}

test('a choice is saved in a cookie for every pegasusesu.org.uk address', () => {
  const page = load();
  page.pick('dark');
  assert.equal(page.written.at(-1), 'pegasus-theme=dark; Path=/; Max-Age=31536000; SameSite=Lax; Domain=pegasusesu.org.uk; Secure');
  assert.equal(load({ host: 'budget.pegasusesu.org.uk', jar: page.jar }).theme(), 'dark');
});

test('elsewhere, such as in development, the cookie belongs to that address only', () => {
  for (const host of ['localhost', 'kit.example.workers.dev', 'notpegasusesu.org.uk']) {
    const page = load({ host, protocol: 'http:' });
    page.pick('dark');
    assert.equal(page.written.at(-1), 'pegasus-theme=dark; Path=/; Max-Age=31536000; SameSite=Lax', host);
  }
});

test('a choice made before the cookie moves into it', () => {
  const page = load({ storage: { 'pegasus-theme': 'dark' } });
  assert.equal(page.theme(), 'dark');
  assert.equal(page.jar['pegasus-theme'], 'dark');
  assert.deepEqual(page.storage, {});
});

test('the shared choice, including Auto, wins over an old one', () => {
  const first = load();
  first.pick('auto');
  assert.equal(first.jar['pegasus-theme'], 'auto');
  const other = load({ host: 'teams.pegasusesu.org.uk', jar: first.jar, storage: { 'pegasus-theme': 'dark' } });
  assert.equal(other.theme(), 'light');
  assert.deepEqual(other.storage, {});
});

test('nothing is written until someone chooses', () => {
  assert.deepEqual(load({ dark: true }).written, []);
});

test('a page left open picks up a change made in another tool', () => {
  const page = load();
  page.jar['pegasus-theme'] = 'dark';
  page.fire('pageshow');
  assert.equal(page.theme(), 'dark');
});

test('with cookies blocked the switch still works, and an old choice is kept', () => {
  const page = load({ blocked: true, storage: { 'pegasus-theme': 'dark' } });
  assert.deepEqual(page.storage, { 'pegasus-theme': 'dark' });
  page.pick('dark');
  assert.equal(page.theme(), 'dark');
});
