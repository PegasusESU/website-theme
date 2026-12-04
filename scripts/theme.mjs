// What the starter and the projects made from it share.
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

export const ROOT = resolve(fileURLToPath(new URL('..', import.meta.url)));
export const TEMPLATE = join(ROOT, 'template');

/**
 * Files that belong to the theme. `npm run update` replaces them in every project, so a
 * project never edits them. A folder means every file in it.
 */
export const THEME_FILES = [
  'public/assets/styles.css',
  'public/assets/theme.js',
  'public/assets/footer.js',
  'public/assets/js/ui.js',
  'public/assets/icons.svg',
  'public/assets/icons.LICENSE',
  'public/assets/fonts',
  'public/assets/img/pegasus-esu-purple.png',
  'public/assets/img/pegasus-esu-white.png',
  'test/shell.test.js',
  '.github/dependabot.yml',
];

export function filesUnder(path) {
  if (!statSync(path).isDirectory()) return [path];
  return readdirSync(path).filter((f) => f !== '.DS_Store').flatMap((f) => filesUnder(join(path, f)));
}

/** desktop: wide pages. mobile: one narrow column, for forms mostly filled in on phones. */
export const LAYOUTS = ['desktop', 'mobile'];
/** on: the heading's last word is purple. off: it matches the rest of the heading. */
export const FOCUS = ['on', 'off'];

/** The project's saved settings (theme.json). */
export function settings(dir) {
  const file = join(dir, 'theme.json');
  const saved = existsSync(file) ? JSON.parse(readFileSync(file, 'utf8')) : {};
  const layout = saved.layout || 'desktop';
  if (!LAYOUTS.includes(layout)) throw new Error(`${file}: layout must be ${LAYOUTS.join(' or ')}, not "${layout}".`);
  const focus = saved.focus || 'on';
  if (!FOCUS.includes(focus)) throw new Error(`${file}: focus must be ${FOCUS.join(' or ')}, not "${focus}".`);
  return { ...saved, layout, focus };
}

/** Puts the saved settings on each page. Pages a Worker builds itself set these on <html> themselves. */
export function applySettings(dir) {
  const { layout, focus } = settings(dir);
  const pages = join(dir, 'public');
  if (!existsSync(pages)) return;
  for (const name of readdirSync(pages).filter((f) => f.endsWith('.html'))) {
    const file = join(pages, name);
    const html = readFileSync(file, 'utf8');
    const next = html.replace(/<html\b[^>]*>/, (tag) => `${tag.slice(0, -1).replace(/\s+data-(layout|focus)="[^"]*"/g, '')} data-layout="${layout}" data-focus="${focus}">`);
    if (next !== html) writeFileSync(file, next);
  }
}

/** Records in the project which theme it has, keeping its settings. A project is recognised by this file. */
export function stamp(dir, { layout, focus } = settings(dir)) {
  const { version } = JSON.parse(readFileSync(join(ROOT, 'package.json'), 'utf8'));
  let commit = null;
  try { commit = execFileSync('git', ['-C', ROOT, 'rev-parse', '--short', 'HEAD'], { stdio: ['ignore', 'pipe', 'ignore'] }).toString().trim(); } catch { /* no commit yet */ }
  writeFileSync(join(dir, 'theme.json'), JSON.stringify({ theme: 'PegasusESU/website-theme', version, commit, layout, focus }, null, 2) + '\n');
}
