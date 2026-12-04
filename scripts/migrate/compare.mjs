// Writes compare.html beside a before/ and an after/ folder of screenshots, side by side:
//   npm run compare -- <folder holding before/ and after/> [config.mjs]
import { existsSync, readdirSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { args, escape, loadConfig, usage } from './lib.mjs';
import { shotList } from './pages.mjs';

export function comparePage(dir, config) {
  const names = (side) => (existsSync(join(dir, side)) ? readdirSync(join(dir, side)).filter((f) => f.endsWith('.png')).map((f) => f.slice(0, -4)) : []);
  const have = new Set([...names('before'), ...names('after')]);
  const groups = new Map();
  for (const s of config ? shotList(config) : []) {
    if (!have.delete(s.file)) continue;
    if (!groups.has(s.group)) groups.set(s.group, []);
    groups.get(s.group).push(s.file);
  }
  if (have.size) groups.set(config ? 'Other' : 'Pages', [...have].sort());
  const figure = (side, n) => `<figure><figcaption>${side}</figcaption>${existsSync(join(dir, side, n + '.png'))
    ? `<a href="${side}/${n}.png"><img loading="lazy" src="${side}/${n}.png" alt="${side}: ${escape(n)}"></a>` : `<p>(no ${side} screenshot)</p>`}</figure>`;
  const sections = [...groups].map(([title, list], i) => `<h2 id="g${i}">${escape(title)}</h2>` + list.map((n) => `<h3>${escape(n.replaceAll('-', ' '))}</h3><div class="pair">${figure('before', n)}${figure('after', n)}</div>`).join('\n'));
  return `<!doctype html><meta charset="utf-8"><title>Before and after</title><style>body{font:15px system-ui;margin:24px;background:#222;color:#eee}.pair{display:grid;grid-template-columns:1fr 1fr;gap:16px;align-items:start;margin-bottom:28px}img{max-width:100%;border:1px solid #555}figure{margin:0}a{color:#c9a6ff}</style><h1>Before and after</h1><p>${[...groups.keys()].map((t, i) => `<a href="#g${i}">${escape(t)}</a>`).join(' · ')}</p>\n${sections.join('\n')}\n`;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const a = args();
  if (!a._.length) usage('Usage: npm run compare -- <folder holding before/ and after/> [config.mjs]');
  const dir = resolve(a._[0]);
  writeFileSync(join(dir, 'compare.html'), comparePage(dir, a._[1] && await loadConfig(a._[1])));
  console.log(join(dir, 'compare.html'));
}
