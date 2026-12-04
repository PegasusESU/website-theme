// What the migration tools share: reading arguments and a project's config, git, and Chrome.
import { execFileSync, spawn } from 'node:child_process';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

/** { _: [positional], name: value } from `a b --name value`. */
export function args(argv = process.argv.slice(2)) {
  const out = { _: [] };
  for (let i = 0; i < argv.length; i++) {
    if (argv[i].startsWith('--')) out[argv[i].slice(2)] = argv[++i];
    else out._.push(argv[i]);
  }
  return out;
}
export function usage(text) { console.error(text); process.exit(1); }
export const loadConfig = async (file) => (await import(pathToFileURL(resolve(file)).href)).default;

export const git = (dir, ...a) => execFileSync('git', ['-C', dir, ...a], { maxBuffer: 1 << 28, stdio: ['ignore', 'pipe', 'pipe'] });
/** A file's text at a commit, or '' where it didn't exist. */
export function at(dir, ref, path) { try { return git(dir, 'show', `${ref}:${path}`).toString(); } catch { return ''; } }

export const escape = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

/** The Chrome already on this computer. Imported only when needed, so `npm test` never wants a browser. */
export async function chrome() {
  const { chromium } = await import('playwright-core');
  return { chromium, options: { channel: 'chrome' } };
}
/** Loads a page and lets it settle. A request that never finishes doesn't hold things up for ever. */
export async function visit(page, url, settle = 900) {
  await page.goto(url, { waitUntil: 'load' });
  await page.waitForLoadState('networkidle', { timeout: 6000 }).catch(() => {});
  await page.waitForTimeout(settle);
}

const answers = async (base) => { try { await fetch(base + '/api/version', { signal: AbortSignal.timeout(2000) }); return true; } catch { return false; } };
const pause = (ms) => new Promise((r) => setTimeout(r, ms));
/** Runs `npm run dev` in a folder until stop() is called. Refuses a port something else is using. */
export async function devServer(dir, port) {
  const base = `http://localhost:${port}`;
  if (await answers(base)) throw new Error(`Something is already running on port ${port}. Stop it, or pass --port.`);
  const child = spawn('npm', ['run', 'dev', '--', '--port', String(port)], { cwd: dir, detached: true, stdio: 'ignore' });
  const stop = async () => {
    try { process.kill(-child.pid, 'SIGTERM'); } catch { /* already gone */ }
    for (let i = 0; i < 40 && await answers(base); i++) await pause(250);
  };
  for (let i = 0; i < 120; i++) {
    if (await answers(base)) return { base, stop };
    await pause(500);
  }
  await stop();
  throw new Error(`The dev server in ${dir} didn't start. Run \`npm run dev\` there to see why.`);
}
