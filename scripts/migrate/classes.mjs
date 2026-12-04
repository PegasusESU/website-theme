// After moving a project onto the theme: which classes had styles before, have none now, and are
// still named in the code?
//   npm run classes -- <project> [--old origin/main] [--css public/assets/styles.css,public/assets/other.css]
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { args, at, usage } from './lib.mjs';

const strip = (css) => css.replace(/\/\*[^]*?\*\//g, '').replace(/url\([^)]*\)|"[^"]*"/g, '');
const classNames = (css) => new Set([...strip(css).matchAll(/\.([a-zA-Z_][\w-]*)/g)].map((m) => m[1]));

export function lostClasses(project, { old = 'origin/main', css = ['public/assets/styles.css'] } = {}) {
  const before = classNames(css.map((f) => at(project, old, f)).join('\n'));
  if (!before.size) throw new Error(`No styles found at ${old} in ${css.join(', ')}. Pass --css with the project's old stylesheets.`);
  const now = ['public/assets/theme/styles.css', 'public/assets/app.css'].map((f) => join(project, f));
  if (!existsSync(now[0])) throw new Error('The theme has not been copied in: run npm install in the project.');
  const after = classNames(now.filter(existsSync).map((f) => readFileSync(f, 'utf8')).join('\n'));
  const code = ['public', 'src'].filter((d) => existsSync(join(project, d)))
    .flatMap((d) => readdirSync(join(project, d), { recursive: true, withFileTypes: true }))
    .filter((f) => f.isFile() && /\.(js|html)$/.test(f.name))
    .map((f) => join(f.parentPath, f.name))
    .filter((f) => !/(^|\/)(theme|vendor)\//.test(relative(project, f)))
    .map((f) => readFileSync(f, 'utf8')).join('\n');
  const gone = [...before].filter((c) => !after.has(c));
  const named = (c) => new RegExp(`(h\\('[\\w.-]*\\.${c}(?![\\w-])|'\\.${c}'|class(Name)?\\s*[=:]\\s*["'\`][^"'\`]*(?<![\\w-])${c}(?![\\w-])|classList\\.\\w+\\([^)]*'${c}'|querySelector\\w*\\([^)]*\\.${c}(?![\\w-]))`).test(code);
  return { gone, used: gone.filter(named) };
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const a = args();
  if (!a._.length) usage('Usage: npm run classes -- <project> [--old origin/main] [--css <old stylesheets, comma separated>]');
  const { gone, used } = lostClasses(resolve(a._[0]), { ...(a.old && { old: a.old }), ...(a.css && { css: a.css.split(',') }) });
  console.log('Classes no longer styled:', gone.join(' ') || 'none');
  console.log('Of those, still named in code:', used.join(' ') || 'none');
  console.log('Check each against the old screenshots: a class used only to find an element needs no style.');
}
