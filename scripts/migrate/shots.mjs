// Screenshots of a project's pages, reporting console errors and sideways scrolling:
//   npm run shots -- <config.mjs> <output folder> [--base <address>] [--only <part of a name>]
// Start the project first (`npm run dev` there). Use made-up data: never a live site with real data.
import { mkdirSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { args, chrome, loadConfig, usage, visit } from './lib.mjs';
import { shotList } from './pages.mjs';

const a = args();
if (a._.length < 2) usage('Usage: npm run shots -- <config.mjs> <output folder> [--base <address>] [--only <part of a name>]');
const config = await loadConfig(a._[0]);
const out = resolve(a._[1]);
const base = a.base || config.base || 'http://localhost:8787';
const list = shotList(config).filter((s) => !a.only || s.file.includes(a.only));
mkdirSync(out, { recursive: true });

const { chromium, options } = await chrome();
const browser = await chromium.launch(options);
const problems = [];
let taken = 0;
for (const s of list) {
  const ctx = await browser.newContext({ viewport: s.size, colorScheme: s.scheme, serviceWorkers: 'block', locale: 'en-GB' });
  try {
    if (s.signedOut && config.signedOutCookie) await ctx.addCookies([{ ...config.signedOutCookie, url: base }]);
    const page = await ctx.newPage();
    // `allow` is a pattern for errors the page is meant to raise, such as the 404 behind a dead link.
    const report = (text) => { if (!(s.allow || (s.signedOut && /\b401\b/))?.test?.(text)) problems.push(`${s.file}: ${text.slice(0, 200)}`); };
    page.on('console', (m) => { if (m.type() === 'error') report(m.text()); });
    page.on('pageerror', (e) => report(e.message));
    await visit(page, base + s.path);
    if (s.act) { await s.act(page); await page.waitForTimeout(500); }
    const { height, over } = await page.evaluate(() => ({ height: document.documentElement.scrollHeight, over: document.documentElement.scrollWidth - document.documentElement.clientWidth }));
    const path = join(out, s.file + '.png');
    if (s.viewport) await page.screenshot({ path });
    else await page.screenshot({ path, fullPage: true, clip: { x: 0, y: 0, width: s.size.width, height: Math.min(height, s.max || 1900) } });
    taken++;
    if (over > 1) problems.push(`${s.file}: the page scrolls sideways by ${over}px`);
  } catch (e) {
    problems.push(`${s.file}: ${e.message.split('\n')[0]}`);
  }
  await ctx.close();
}
await browser.close();
console.log(`${taken} of ${list.length} pictures taken, in ${out}`);
console.log(problems.length ? problems.join('\n') : 'No console errors or sideways scrolling.');
if (problems.length) process.exitCode = 1;
