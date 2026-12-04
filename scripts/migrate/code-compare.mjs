// The code before and after a migration: a summary, side-by-side differences and a patch.
//   npm run code-compare -- <project> <output folder> [--old origin/main] [--new HEAD] [--notes <file.md>]
// --notes is added to the summary: say what behaviour moved and what did not change.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { gzipSync } from 'node:zlib';
import { args, at, escape, git, usage } from './lib.mjs';

const count = (text) => text.split('\n').length - 1;
const number = (n) => n.toLocaleString('en-GB');

function sideBySide(patch) {
  const files = [];
  let rows, removed = [], added = [];
  const cell = (kind, text) => `<td class="${kind}">${text == null ? '' : escape(text)}</td>`;
  const flush = () => {
    for (let i = 0; i < Math.max(removed.length, added.length); i++) rows.push(`<tr>${cell(removed[i] == null ? '' : 'del', removed[i])}${cell(added[i] == null ? '' : 'add', added[i])}</tr>`);
    removed = []; added = [];
  };
  let inHunk = false;
  for (const line of patch.split('\n')) {
    if (line.startsWith('diff --git ')) { if (rows) flush(); rows = []; inHunk = false; files.push({ name: line.split(' b/').pop(), rows }); }
    else if (line.startsWith('@@')) { flush(); inHunk = true; rows.push(`<tr class="hunk"><td colspan="2">${escape(line)}</td></tr>`); }
    else if (!inHunk) continue;
    else if (line.startsWith('-')) removed.push(line.slice(1));
    else if (line.startsWith('+')) added.push(line.slice(1));
    else if (line.startsWith(' ')) { flush(); rows.push(`<tr>${cell('', line.slice(1))}${cell('', line.slice(1))}</tr>`); }
  }
  if (rows) flush();
  const style = 'body{font:14px system-ui;margin:20px}table{font:12px ui-monospace,Menlo,monospace;border-collapse:collapse;width:100%;table-layout:fixed;margin:8px 0 18px}td{vertical-align:top;white-space:pre-wrap;overflow-wrap:anywhere;padding:0 4px;width:50%}.add{background:#d6f5d6}.del{background:#ffd7d7}.hunk{color:#777;background:#f1f1f4}summary{cursor:pointer;font-weight:700;padding:5px 0}';
  return `<!doctype html><meta charset="utf-8"><title>Code: old and new</title><style>${style}</style><h1>Code: old (left) and new (right)</h1><p>Choose a file to open it. Binary files show no lines.</p>\n`
    + files.map((f) => `<details><summary>${escape(f.name)}</summary><table>${f.rows.join('')}</table></details>`).join('\n') + '\n';
}

/** What the page's stylesheets weigh, going by the ones public/index.html links. */
function stylesheets(project, ref, disk) {
  const links = [...at(project, ref, 'public/index.html').matchAll(/<link[^>]*rel="stylesheet"[^>]*href="\/([^"?#]+)/g)].map((m) => 'public/' + m[1]);
  const text = links.map((f) => at(project, ref, f) || (disk && existsSync(join(project, f)) ? readFileSync(join(project, f), 'utf8') : '')).join('');
  return text ? `${Math.round(Buffer.byteLength(text) / 1024)} KB (${Math.round(gzipSync(text).length / 1024)} KB compressed)` : 'none found';
}

export function codeCompare(project, out, { old = 'origin/main', to = 'HEAD', notes = '' } = {}) {
  const range = [old, to];
  const patch = git(project, 'diff', '--no-renames', ...range).toString();
  const changed = git(project, 'diff', '--no-renames', '--name-status', ...range).toString().trim().split('\n').filter(Boolean).map((l) => l.split('\t'));
  const code = changed.map(([, f]) => f).filter((f) => /\.(js|mjs|css)$/.test(f) && !/(^test\/|\/vendor\/)/.test(f));
  const rows = code.map((f) => [f, count(at(project, old, f)), count(at(project, to, f))]).sort((x, y) => y[1] - x[1]);
  const total = (i) => rows.reduce((sum, r) => sum + r[i], 0);
  const theme = join(project, 'public', 'assets', 'theme');
  const supplied = ['styles.css', 'theme.js', 'footer.js', 'ui.js', 'patterns.js'].filter((f) => existsSync(join(theme, f))).map((f) => [f, count(readFileSync(join(theme, f), 'utf8'))]);
  const list = (letter) => changed.filter(([s]) => s === letter).map(([, f]) => `- \`${f}\``).join('\n') || '- none';
  const md = `# The old code against the new

- **Old:** \`${old}\`
- **New:** \`${to}\`

Side-by-side differences: [code-diff.html](code-diff.html). The same as a patch: [code.patch](code.patch).

## Size of the change

${git(project, 'diff', '--no-renames', '--shortstat', ...range).toString().trim()}

## Lines of script and style in the files that changed

| File | Old | New |
| --- | ---: | ---: |
${rows.map(([f, o, n]) => `| \`${f}\` | ${number(o)} | ${number(n)} |`).join('\n')}
| **Total** | **${number(total(1))}** | **${number(total(2))}** |

## What comes from the theme

| File | Lines |
| --- | ---: |
${supplied.map(([f, n]) => `| \`${f}\` | ${number(n)} |`).join('\n')}
| **Total** | **${number(supplied.reduce((s, [, n]) => s + n, 0))}** |

## Stylesheets a browser downloads for the main page

| Old | New |
| --- | --- |
| ${stylesheets(project, old, false)} | ${stylesheets(project, to, true)} |

## Files removed

${list('D')}

## Files added

${list('A')}
${notes ? '\n' + notes.trim() + '\n' : ''}`;
  mkdirSync(out, { recursive: true });
  writeFileSync(join(out, 'CODE-COMPARISON.md'), md);
  writeFileSync(join(out, 'code.patch'), patch);
  writeFileSync(join(out, 'code-diff.html'), sideBySide(patch));
  return { rows, supplied, md };
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const a = args();
  if (a._.length < 2) usage('Usage: npm run code-compare -- <project> <output folder> [--old origin/main] [--new HEAD] [--notes <file.md>]');
  const { md } = codeCompare(resolve(a._[0]), resolve(a._[1]), { ...(a.old && { old: a.old }), ...(a.new && { to: a.new }), ...(a.notes && { notes: readFileSync(resolve(a.notes), 'utf8') }) });
  console.log(md);
}
