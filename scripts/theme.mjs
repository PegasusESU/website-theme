// What the starter and the projects made from it share.
import { execFileSync } from 'node:child_process';
import { readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs';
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

/** Records in the project which theme it has. A project is recognised by this file. */
export function stamp(dir) {
  const { version } = JSON.parse(readFileSync(join(ROOT, 'package.json'), 'utf8'));
  let commit = null;
  try { commit = execFileSync('git', ['-C', ROOT, 'rev-parse', '--short', 'HEAD'], { stdio: ['ignore', 'pipe', 'ignore'] }).toString().trim(); } catch { /* no commit yet */ }
  writeFileSync(join(dir, 'theme.json'), JSON.stringify({ theme: 'PegasusESU/website-theme', version, commit }, null, 2) + '\n');
}
