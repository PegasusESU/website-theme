// Brings projects up to the current theme: replaces the theme's files (THEME_FILES in theme.mjs).
//   npm run update -- --all          every folder beside website-theme that has a theme.json
//   npm run update -- ../<project>   one project
// A project with uncommitted changes is left alone, so nothing unsaved is overwritten.
import { execFileSync } from 'node:child_process';
import { copyFileSync, existsSync, mkdirSync, readdirSync } from 'node:fs';
import { dirname, join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { ROOT, TEMPLATE, THEME_FILES, applySettings, filesUnder, settings, stamp } from './theme.mjs';

export function updateProject(dir) {
  const target = resolve(dir);
  if (!existsSync(join(target, 'theme.json'))) throw new Error(`${target} has no theme.json, so it wasn't made from this theme.`);
  const dirty = execFileSync('git', ['-C', target, 'status', '--porcelain']).toString().trim();
  // A brand new project with nothing committed has nothing to compare against.
  let committed = true;
  try { execFileSync('git', ['-C', target, 'rev-parse', '--verify', '-q', 'HEAD'], { stdio: 'ignore' }); } catch { committed = false; }
  if (dirty || !committed) throw new Error(`${target} has uncommitted changes. Commit them, then run the update again.`);
  settings(target); // a mistyped setting stops here, before anything is replaced
  for (const entry of THEME_FILES) {
    for (const source of filesUnder(join(TEMPLATE, entry))) {
      const to = join(target, relative(TEMPLATE, source));
      mkdirSync(dirname(to), { recursive: true });
      copyFileSync(source, to);
    }
  }
  stamp(target);
  applySettings(target);
  return execFileSync('git', ['-C', target, 'status', '--porcelain']).toString().trim();
}

export function themedProjects(projects = resolve(ROOT, '..')) {
  return readdirSync(projects).map((name) => join(projects, name)).filter((dir) => dir !== ROOT && existsSync(join(dir, 'theme.json')));
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const args = process.argv.slice(2);
  const dirs = args.includes('--all') ? themedProjects() : args;
  if (!dirs.length) { console.log(args.includes('--all') ? 'No projects use the theme yet.' : 'Usage: npm run update -- --all | <project folder>'); process.exit(args.includes('--all') ? 0 : 1); }
  for (const dir of dirs) {
    try {
      const changed = updateProject(dir);
      console.log(changed ? `${dir}: updated. Run its tests, check the pages, commit and deploy.\n${changed}` : `${dir}: already up to date.`);
    } catch (e) {
      console.error(e.message);
      process.exitCode = 1;
    }
  }
}
