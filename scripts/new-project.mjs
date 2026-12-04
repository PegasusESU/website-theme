// Makes a new Pegasus ESU tool from template/:
//   npm run new -- <subdomain> "<Title>" [--description "..."] [--short "..."] [--dir <folder>]
// It lands beside website-theme (../<subdomain>) and deploys to <subdomain>.pegasusesu.org.uk.
import { execFileSync } from 'node:child_process';
import { copyFileSync, existsSync, mkdirSync, readFileSync, readdirSync, renameSync, writeFileSync } from 'node:fs';
import { dirname, join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';
import { ROOT, TEMPLATE, filesUnder, stamp } from './theme.mjs';

const TEXT = /(\.(html|js|json|jsonc|md|webmanifest|yml)|_headers|_gitignore)$/;

/** A sibling project already using this address or Worker name, which a deploy would take over. */
export function clash(subdomain, projects) {
  if (!existsSync(projects)) return null;
  for (const name of readdirSync(projects)) {
    for (const config of ['wrangler.jsonc', 'wrangler.json', 'wrangler.toml']) {
      const file = join(projects, name, config);
      if (!existsSync(file)) continue;
      const text = readFileSync(file, 'utf8');
      const address = new RegExp(`["'/]${subdomain}\\.pegasusesu\\.org\\.uk`);
      const worker = new RegExp(`^\\s*"?name"?\\s*[:=]\\s*"${subdomain}"`, 'm');
      if (address.test(text) || worker.test(text)) return file;
    }
  }
  return null;
}

export function newProject({ subdomain, title, description, short, dir, projects = resolve(ROOT, '..') }) {
  if (!/^[a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?$/.test(subdomain || '')) throw new Error('The subdomain must be lower-case letters, numbers and hyphens, such as "kit-hire".');
  if (!title?.trim()) throw new Error('Give the tool a title, such as "Kit hire".');
  const used = clash(subdomain, projects);
  if (used) throw new Error(`"${subdomain}" is already used by ${used}. Choose another subdomain.`);
  const target = resolve(dir || join(projects, subdomain));
  if (existsSync(target)) throw new Error(`${target} already exists.`);

  const values = { SUBDOMAIN: subdomain, WORKER: subdomain, TITLE: title.trim(), SHORT: (short || title).trim(), DESCRIPTION: (description || `${title.trim()}, a Pegasus ESU tool.`).trim() };
  const html = (s) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const json = (s) => JSON.stringify(s).slice(1, -1);

  for (const source of filesUnder(TEMPLATE)) {
    const to = join(target, relative(TEMPLATE, source));
    mkdirSync(dirname(to), { recursive: true });
    if (!TEXT.test(source)) { copyFileSync(source, to); continue; }
    const escape = /\.html$/.test(source) ? html : /\.(json|jsonc|webmanifest)$/.test(source) ? json : (s) => s;
    writeFileSync(to, readFileSync(source, 'utf8').replace(/\{\{(SUBDOMAIN|WORKER|TITLE|SHORT|DESCRIPTION)\}\}/g, (_, key) => escape(values[key])));
  }
  // template/package.json carries a valid stand-in name, so Dependabot can read it.
  const manifest = join(target, 'package.json');
  writeFileSync(manifest, JSON.stringify({ ...JSON.parse(readFileSync(manifest, 'utf8')), name: values.WORKER }, null, 2) + '\n');
  renameSync(join(target, '_gitignore'), join(target, '.gitignore'));
  stamp(target);
  return target;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try {
    const { values, positionals } = parseArgs({ allowPositionals: true, options: { description: { type: 'string' }, short: { type: 'string' }, dir: { type: 'string' } } });
    const [subdomain, title] = positionals;
    const target = newProject({ subdomain, title, ...values });
    execFileSync('git', ['init', '-q', '-b', 'main', target]);
    console.log(`Made ${target}\n\nNext:\n  cd ${target}\n  npm install\n  npm run dev      # http://localhost:8787\n  npm test\n  # fill in public/privacy.html, then:\n  npm run deploy   # https://${subdomain}.pegasusesu.org.uk`);
  } catch (e) {
    console.error(e.message);
    console.error('Usage: npm run new -- <subdomain> "<Title>" [--description "..."] [--short "..."] [--dir <folder>]');
    process.exit(1);
  }
}
