// What someone already using a project sees when the new version arrives, with its service worker:
//   npm run upgrade-check -- <project> <output folder> [--old origin/main] [--config <config.mjs>] [--port 8787]
// Runs the old version, then the folder as it is now, in one browser profile on made-up local data.
// It compares the first load after the release with the second, and then goes offline.
import { cpSync, existsSync, mkdirSync, mkdtempSync, rmSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { args, chrome, devServer, git, loadConfig, usage, visit } from './lib.mjs';

const a = args();
if (a._.length < 2) usage('Usage: npm run upgrade-check -- <project> <output folder> [--old origin/main] [--config <config.mjs>] [--port 8787]');
const project = resolve(a._[0]);
const out = resolve(a._[1]);
const old = a.old || 'origin/main';
const port = Number(a.port) || 8787;
const upgrade = (a.config && (await loadConfig(a.config)).upgrade) || {};
const path = upgrade.path || '/';
mkdirSync(out, { recursive: true });
const temp = mkdtempSync(join(tmpdir(), 'upgrade-'));
const before = join(temp, 'old');

console.log(`Preparing ${old}…`);
execFileSync('git', ['clone', '-q', '--no-checkout', project, before]);
git(before, 'checkout', '-q', git(project, 'rev-parse', old).toString().trim());
execFileSync('npm', ['ci', '--silent'], { cwd: before, stdio: 'inherit' });
// The same made-up data and local settings for both.
for (const f of ['.wrangler', '.dev.vars']) if (existsSync(join(project, f))) cpSync(join(project, f), join(before, f), { recursive: true });

const { chromium, options } = await chrome();
const errors = [];
async function run(dir, work) {
  const server = await devServer(dir, port);
  const context = await chromium.launchPersistentContext(join(temp, 'profile'), { ...options, viewport: { width: 1280, height: 900 }, locale: 'en-GB' });
  try {
    const page = context.pages()[0] || await context.newPage();
    let offline = false;
    page.on('console', (m) => { if (m.type() === 'error' && !offline) errors.push(m.text().slice(0, 200)); });
    page.on('pageerror', (e) => errors.push(e.message));
    return await work(page, server.base, async () => { offline = true; await context.setOffline(true); });
  } finally {
    await context.close();
    await server.stop();
  }
}
const load = (page, base) => visit(page, base + path, 2500);
const state = (page) => page.evaluate(async () => ({
  caches: await caches.keys(),
  storage: Object.keys(localStorage).sort(),
  theme: document.documentElement.dataset.theme,
  heading: document.querySelector('h1')?.innerText,
  // What the page is built from: old scripts on a new page show up as different elements.
  built: [...new Set([...document.querySelectorAll('main *')].map((e) => e.localName + [...e.classList].sort().map((c) => '.' + c).join('') + (e.localName === 'use' ? e.getAttribute('href') : '')))].sort(),
}));
const show = (label, s) => console.log(`${label}: heading ${JSON.stringify(s.heading)}, theme ${s.theme}\n  caches ${s.caches.join(', ') || 'none'}\n  storage ${s.storage.join(', ') || 'none'}`);

try {
  await run(before, async (page, base) => {
    await load(page, base);
    // Set what an existing user would have saved, under the old names.
    if (upgrade.seed) { await upgrade.seed(page); await load(page, base); }
    show('Old version', await state(page));
  });
  errors.length = 0;
  await run(project, async (page, base, goOffline) => {
    await load(page, base);
    const first = await state(page);
    await page.screenshot({ path: join(out, 'upgrade-first-load.png') });
    show('First load after the release', first);
    await load(page, base);
    const second = await state(page);
    await page.screenshot({ path: join(out, 'upgrade-second-load.png') });
    show('Second load', second);
    const only = (x, y) => x.built.filter((e) => !y.built.includes(e));
    const missing = only(second, first), stale = only(first, second);
    if (missing.length || stale.length) {
      console.log(`\nTHE FIRST LOAD DIFFERS FROM THE SECOND. Existing users see this once; tell the owner.\n  only on the first load: ${stale.slice(0, 12).join(' ') || 'nothing'}\n  only on the second: ${missing.slice(0, 12).join(' ') || 'nothing'}\n`);
    } else console.log('\nThe first and second loads are built the same way.\n');
    const online = errors.splice(0);
    await goOffline();
    await page.reload({ waitUntil: 'domcontentloaded' }).catch((e) => errors.push(e.message.split('\n')[0]));
    await page.waitForTimeout(2500);
    const off = await state(page).catch(() => null);
    if (off) show('Offline', off); else console.log('Offline: the page did not open.');
    console.log(online.length ? 'Errors while online:\n  ' + online.join('\n  ') : 'No errors while online.');
    if (online.length || !off) process.exitCode = 1;
  });
} finally {
  rmSync(temp, { recursive: true, force: true });
}
