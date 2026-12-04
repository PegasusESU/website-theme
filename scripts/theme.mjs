// What the repository's own scripts share.
import { readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

export { FOCUS, LAYOUTS, settings } from '../lib/settings.mjs';

export const ROOT = resolve(fileURLToPath(new URL('..', import.meta.url)));
export const TEMPLATE = join(ROOT, 'template');
export const THEME = join(ROOT, 'theme');
export const NAME = 'pegasus-website-theme';

export const version = () => JSON.parse(readFileSync(join(ROOT, 'package.json'), 'utf8')).version;
/** How a project asks npm for this theme: the public repository, pinned to a version's tag. */
export const spec = (v = version()) => `github:PegasusESU/website-theme#v${v}`;

export function filesUnder(path) {
  if (!statSync(path).isDirectory()) return [path];
  return readdirSync(path).filter((f) => f !== '.DS_Store').flatMap((f) => filesUnder(join(path, f)));
}

/** A new project's saved settings. */
export const saveSettings = (dir, { layout, focus }) => writeFileSync(join(dir, 'theme.json'), JSON.stringify({ layout, focus }, null, 2) + '\n');
