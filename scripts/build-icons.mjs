// Builds template/public/assets/icons.svg: one <symbol> per Lucide icon in ICONS below.
// Pages use them as <svg class="icon" aria-hidden="true"><use href="/assets/icons.svg#plus"/></svg>,
// or icon('plus') from assets/js/ui.js. The sprite is served from the site itself, so the
// Content-Security-Policy ('self' only) needs no change.
//
// To add an icon: find its name at https://lucide.dev/icons, add it here, run `npm run icons`.
// A project made earlier can rerun this with --out <its public/assets/icons.svg>.

import { readFileSync, writeFileSync, existsSync, copyFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

export const ICONS = [
  // Navigation and layout
  'house', 'menu', 'x', 'chevron-down', 'chevron-up', 'chevron-left', 'chevron-right', 'arrow-left', 'arrow-right', 'external-link',
  // Actions
  'plus', 'pencil', 'trash-2', 'copy', 'link', 'share-2', 'download', 'upload', 'printer', 'search', 'save', 'refresh-cw', 'filter', 'ellipsis',
  // Status and messages
  'check', 'circle-check', 'info', 'triangle-alert', 'circle-alert', 'circle-help', 'loader-circle', 'lock', 'eye',
  // People, accounts and time
  'user', 'users', 'log-in', 'log-out', 'settings', 'calendar', 'clock', 'mail',
  // Appearance switch
  'sun', 'moon', 'monitor',
];

const here = dirname(fileURLToPath(import.meta.url));
const root = resolve(here, '..');
const src = join(root, 'node_modules', 'lucide-static', 'icons');

export function buildSprite(names = ICONS) {
  const symbols = names.map((name) => {
    const file = join(src, `${name}.svg`);
    if (!existsSync(file)) throw new Error(`No Lucide icon called "${name}" (looked for ${file})`);
    const svg = readFileSync(file, 'utf8');
    const inner = svg.slice(svg.indexOf('>', svg.indexOf('<svg')) + 1, svg.lastIndexOf('</svg>'))
      .split('\n').map((l) => l.trim()).filter(Boolean).join('');
    return `  <symbol id="${name}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${inner}</symbol>`;
  });
  const version = JSON.parse(readFileSync(join(root, 'node_modules', 'lucide-static', 'package.json'), 'utf8')).version;
  return `<svg xmlns="http://www.w3.org/2000/svg">\n  <!-- Lucide v${version} (ISC licence, see icons.LICENSE). Built by website-theme/scripts/build-icons.mjs. -->\n${symbols.join('\n')}\n</svg>\n`;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const i = process.argv.indexOf('--out');
  const out = i > -1 ? resolve(process.argv[i + 1]) : join(root, 'template', 'public', 'assets', 'icons.svg');
  writeFileSync(out, buildSprite());
  copyFileSync(join(root, 'node_modules', 'lucide-static', 'LICENSE'), join(dirname(out), 'icons.LICENSE'));
  console.log(`Wrote ${ICONS.length} icons to ${out}`);
}
