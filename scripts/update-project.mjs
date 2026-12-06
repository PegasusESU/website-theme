// Moves projects to this version of the theme straight away, without waiting for Dependabot:
//   npm run update -- --all                      every folder beside website-theme that depends on the theme
//   npm run update -- ../<project>               one project
//   npm run update -- --all --spec <npm spec>    something other than this version's tag
// The tag has to be pushed first. A project with uncommitted changes is left alone.
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { NAME, ROOT, spec } from './theme.mjs';

const manifest = (dir) => { const f = join(dir, 'package.json'); return existsSync(f) ? JSON.parse(readFileSync(f, 'utf8')) : {}; };
export const usesTheme = (dir) => { const p = manifest(dir); return !!(p.devDependencies?.[NAME] || p.dependencies?.[NAME]); };

// Installing one package doesn't run the project's own postinstall, so the theme is copied in after.
// A tool that only uses the theme's sign-in module has none.
const npmInstall = (dir, wanted) => {
  for (const args of [['install', '--save-dev', `${NAME}@${wanted}`], ['run', '--if-present', 'postinstall']]) execFileSync('npm', args, { cwd: dir, stdio: 'inherit' });
};

export function updateProject(dir, { wanted = spec(), install = npmInstall } = {}) {
  const target = resolve(dir);
  if (!usesTheme(target)) throw new Error(`${target} doesn't depend on ${NAME}.`);
  const dirty = execFileSync('git', ['-C', target, 'status', '--porcelain']).toString().trim();
  // A brand new project with nothing committed has nothing to compare against.
  let committed = true;
  try { execFileSync('git', ['-C', target, 'rev-parse', '--verify', '-q', 'HEAD'], { stdio: 'ignore' }); } catch { committed = false; }
  if (dirty || !committed) throw new Error(`${target} has uncommitted changes. Commit them, then run the update again.`);
  install(target, wanted);
  return execFileSync('git', ['-C', target, 'status', '--porcelain']).toString().trim();
}

export function themedProjects(projects = resolve(ROOT, '..')) {
  return readdirSync(projects).map((name) => join(projects, name)).filter((dir) => dir !== ROOT && usesTheme(dir));
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const args = process.argv.slice(2);
  const i = args.indexOf('--spec');
  const wanted = i > -1 ? args.splice(i, 2)[1] : undefined;
  const dirs = args.includes('--all') ? themedProjects() : args;
  if (!dirs.length) { console.log(args.includes('--all') ? 'No projects use the theme yet.' : 'Usage: npm run update -- --all | <project folder> [--spec <npm spec>]'); process.exit(args.includes('--all') ? 0 : 1); }
  for (const dir of dirs) {
    try {
      const changed = updateProject(dir, wanted ? { wanted } : {});
      console.log(changed ? `${dir}: updated. Run its tests, check the pages, commit and deploy.\n${changed}` : `${dir}: already up to date.`);
    } catch (e) {
      console.error(e.message);
      process.exitCode = 1;
    }
  }
}
