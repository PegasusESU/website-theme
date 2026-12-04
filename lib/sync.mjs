#!/usr/bin/env node
// `pegasus-theme`: copies the installed theme into a project's public/assets/theme/ and puts the
// project's theme.json settings on its pages. Projects run it after `npm install` and before
// dev, test and deploy. The folder is not committed: the version in package.json is the theme.
import { cpSync, existsSync, readFileSync, realpathSync, rmSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { applySettings, settings } from './settings.mjs';

export const THEME_DIR = fileURLToPath(new URL('../theme/', import.meta.url));
const { version } = JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8'));
/**
 * A tool with a service worker starts it with importScripts('/assets/theme/version.js') and puts
 * THEME_VERSION in its cache name, so a new theme replaces what is kept for offline use.
 */
export const VERSION_JS = `// Written by pegasus-theme.\nself.THEME_VERSION = '${version}';\n`;

export function sync(dir = process.cwd()) {
  const project = resolve(dir);
  if (!existsSync(join(project, 'public'))) throw new Error(`${project} has no public/ folder.`);
  settings(project); // a mistyped setting stops here, before anything is replaced
  const to = join(project, 'public', 'assets', 'theme');
  rmSync(to, { recursive: true, force: true });
  cpSync(THEME_DIR, to, { recursive: true, filter: (source) => !source.endsWith('.DS_Store') });
  writeFileSync(join(to, 'version.js'), VERSION_JS);
  applySettings(project);
  return to;
}

if (process.argv[1] && realpathSync(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try { sync(); } catch (e) { console.error(e.message); process.exit(1); }
}
