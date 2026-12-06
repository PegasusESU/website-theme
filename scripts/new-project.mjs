// Makes a new Pegasus ESU tool from template/:
//   npm run new -- <subdomain> "<Title>" [--layout desktop|mobile] [--focus on|off] [--eyebrow "..."] [--description "..."]
//                  [--short "..."] [--signin] [--dir <folder>]
// --signin adds the Pegasus ESU sign-in (SIGNIN.md).
// It lands beside website-theme (../<subdomain>) and deploys to <subdomain>.pegasusesu.org.uk.
import { execFileSync } from 'node:child_process';
import { copyFileSync, existsSync, mkdirSync, readFileSync, readdirSync, renameSync, writeFileSync } from 'node:fs';
import { dirname, join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';
import { FOCUS, LAYOUTS, NAME, ROOT, TEMPLATE, filesUnder, saveSettings, spec } from './theme.mjs';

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

const html = (s) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

/** The local port a tool with sign-in uses: the one the sign-in service accepts on a laptop (it has 8787 itself). */
export const SIGNIN_PORT = 8790;

/** Adds the Pegasus ESU sign-in to a new project: the files in template-signin/, and changes to a few others. */
function addSignIn(target, worker) {
  const change = (file, from, to) => {
    const text = readFileSync(join(target, file), 'utf8');
    if (!text.includes(from)) throw new Error(`The template's ${file} has changed: update addSignIn in new-project.mjs.`);
    writeFileSync(join(target, file), text.replace(from, () => to));
  };
  const overlay = join(ROOT, 'template-signin');
  for (const source of filesUnder(overlay)) {
    if (source.endsWith('.DS_Store')) continue;
    const to = join(target, relative(overlay, source));
    mkdirSync(dirname(to), { recursive: true });
    writeFileSync(to, readFileSync(source, 'utf8').replaceAll('{{WORKER}}', worker));
  }
  change('wrangler.jsonc', '"run_worker_first": ["/api/*"]', '"run_worker_first": ["/api/*", "/auth/*"]');
  change('wrangler.jsonc', '"dev": { "port": 8787 },', `"dev": { "port": ${SIGNIN_PORT}, "host": "localhost:${SIGNIN_PORT}", "inspector_port": 9231 },`);
  change('wrangler.jsonc', '"observability": { "enabled": true }', `// The sign-in callback address carries a code, so addresses aren't logged. console.log lines still are.
  "observability": { "enabled": true, "logs": { "enabled": true, "invocation_logs": false }, "traces": { "enabled": false } },
  // The Pegasus ESU sign-in. "app" is this tool's name in auth's src/clients.js.
  "services": [{ "binding": "AUTH", "service": "auth", "entrypoint": "AuthService", "props": { "app": "${worker}" } }]`);
  change('public/_headers', 'Referrer-Policy: no-referrer', 'Referrer-Policy: same-origin');
  // The account button in the app bar, on every page.
  for (const page of ['public/index.html', 'public/privacy.html']) {
    change(page, '<div class="appbar-actions"></div>', '<div class="appbar-actions"><div class="appbar-account" id="appbar-account" hidden></div></div>');
    change(page, '<script src="/assets/theme/footer.js"></script>', '<script src="/assets/theme/footer.js"></script>\n  <script type="module" src="/assets/theme/account.js"></script>');
  }
  change('package.json', '"dev": "wrangler dev"', '"dev": "wrangler dev --var AUTH_ORIGIN:http://localhost:8787"');
  change('README.md', '## Where things go', `## Sign-in

This tool uses the Pegasus ESU sign-in: see
[SIGNIN.md](https://github.com/PegasusESU/website-theme/blob/main/SIGNIN.md). Before it can work:

1. Add \`${worker}\` to \`src/clients.js\` in the \`auth\` project and deploy auth.
2. Add what this tool keeps to the Pegasus ESU privacy policy.

To run it on a laptop, run \`npm run dev\` in \`../auth\` first, then here: http://localhost:${SIGNIN_PORT}.

## Where things go`);
}

/**
 * The page heading: the title with its last word in a <span>, shown in purple. A one-word title keeps
 * the heading colour, and a closing emoji stays outside the span.
 */
export function headingHtml(title) {
  const words = title.trim().split(/\s+/);
  const real = words.filter((w) => /[\p{L}\p{N}]/u.test(w)).length;
  const last = real > 1 ? words.findLastIndex((w) => /[\p{L}\p{N}]/u.test(w)) : -1;
  return words.map((w, i) => (i === last ? `<span>${html(w)}</span>` : html(w))).join(' ');
}

export function newProject({ subdomain, title, description, short, eyebrow, layout = 'desktop', focus = 'on', signin = false, dir, projects = resolve(ROOT, '..') }) {
  if (!/^[a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?$/.test(subdomain || '')) throw new Error('The subdomain must be lower-case letters, numbers and hyphens, such as "kit-hire".');
  if (!title?.trim()) throw new Error('Give the tool a title, such as "Kit hire".');
  if (!LAYOUTS.includes(layout)) throw new Error(`The layout must be ${LAYOUTS.join(' or ')}.`);
  if (!FOCUS.includes(focus)) throw new Error(`The focus must be ${FOCUS.join(' or ')}.`);
  const used = clash(subdomain, projects);
  if (used) throw new Error(`"${subdomain}" is already used by ${used}. Choose another subdomain.`);
  const target = resolve(dir || join(projects, subdomain));
  if (existsSync(target)) throw new Error(`${target} already exists.`);

  const values = { SUBDOMAIN: subdomain, WORKER: subdomain, TITLE: title.trim(), SHORT: (short || title).trim(), DESCRIPTION: (description || `${title.trim()}, a Pegasus ESU tool.`).trim(), EYEBROW_LINE: eyebrow?.trim() ? `        <p class="eyebrow">${html(eyebrow.trim())}</p>\n` : '', LAYOUT: layout, FOCUS: focus, HEADING: headingHtml(title) };
  const json = (s) => JSON.stringify(s).slice(1, -1);

  for (const source of filesUnder(TEMPLATE)) {
    const to = join(target, relative(TEMPLATE, source));
    mkdirSync(dirname(to), { recursive: true });
    if (!TEXT.test(source)) { copyFileSync(source, to); continue; }
    const escape = /\.html$/.test(source) ? html : /\.(json|jsonc|webmanifest)$/.test(source) ? json : (s) => s;
    writeFileSync(to, readFileSync(source, 'utf8').replace(/\{\{(SUBDOMAIN|WORKER|TITLE|SHORT|DESCRIPTION|EYEBROW_LINE|LAYOUT|FOCUS|HEADING)\}\}/g, (_, key) => (key === 'HEADING' || key === 'EYEBROW_LINE' ? values[key] : escape(values[key])) /* those two are already HTML */));
  }
  // template/package.json carries a valid stand-in name, so Dependabot can read it.
  const manifest = join(target, 'package.json');
  const pkg = JSON.parse(readFileSync(manifest, 'utf8'));
  writeFileSync(manifest, JSON.stringify({ ...pkg, name: values.WORKER, devDependencies: { ...pkg.devDependencies, [NAME]: spec() } }, null, 2) + '\n');
  renameSync(join(target, '_gitignore'), join(target, '.gitignore'));
  saveSettings(target, { layout, focus });
  if (signin) addSignIn(target, values.WORKER);
  return target;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try {
    const { values, positionals } = parseArgs({ allowPositionals: true, options: { signin: { type: 'boolean' }, description: { type: 'string' }, eyebrow: { type: 'string' }, layout: { type: 'string' }, focus: { type: 'string' }, short: { type: 'string' }, dir: { type: 'string' } } });
    const [subdomain, title] = positionals;
    const target = newProject({ subdomain, title, ...values });
    execFileSync('git', ['init', '-q', '-b', 'main', target]);
    console.log(`Made ${target}\n\nNext:\n  cd ${target}\n  npm install\n  npm run dev      # http://localhost:8787\n  npm test\n  # fill in public/privacy.html, then:\n  npm run deploy   # https://${subdomain}.pegasusesu.org.uk`);
  } catch (e) {
    console.error(e.message);
    console.error('Usage: npm run new -- <subdomain> "<Title>" [--layout desktop|mobile] [--focus on|off] [--eyebrow "..."] [--description "..."] [--short "..."] [--signin] [--dir <folder>]');
    process.exit(1);
  }
}
