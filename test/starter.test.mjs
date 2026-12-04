import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, mkdirSync, readFileSync, writeFileSync, existsSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { buildSprite } from '../scripts/build-icons.mjs';
import { newProject } from '../scripts/new-project.mjs';
import { updateProject, themedProjects } from '../scripts/update-project.mjs';
import { TEMPLATE, filesUnder } from '../scripts/theme.mjs';

const temp = () => mkdtempSync(join(tmpdir(), 'theme-'));
const read = (dir, file) => readFileSync(join(dir, file), 'utf8');
const git = (dir, ...args) => execFileSync('git', ['-C', dir, '-c', 'user.name=test', '-c', 'user.email=test@example.invalid', '-c', 'commit.gpgsign=false', ...args]);

test('the committed icon sprite matches the list and the installed Lucide (npm run icons)', () => {
  assert.equal(readFileSync(join(TEMPLATE, 'public/assets/icons.svg'), 'utf8'), buildSprite());
});

test('a new project is filled in, deploys to its subdomain and passes its own tests', () => {
  const projects = temp();
  const dir = newProject({ subdomain: 'kit-hire', title: 'Kit "hire" & loans', projects });
  for (const file of filesUnder(dir).filter((f) => !/\.(png|woff2)$/.test(f))) assert.doesNotMatch(readFileSync(file, 'utf8'), /\{\{/, file);
  assert.match(read(dir, 'wrangler.jsonc'), /"pattern": "kit-hire\.pegasusesu\.org\.uk"/);
  assert.match(read(dir, 'public/index.html'), /Kit &quot;hire&quot; &amp; loans/);
  assert.equal(JSON.parse(read(dir, 'public/assets/manifest.webmanifest')).name, 'Kit "hire" & loans');
  assert.equal(JSON.parse(read(dir, 'package.json')).name, 'kit-hire');
  for (const file of ['.gitignore', '.github/dependabot.yml', 'theme.json']) assert.ok(existsSync(join(dir, file)), file);
  const env = { ...process.env };
  delete env.NODE_TEST_CONTEXT; // so the project's tests run as their own run, and a failure fails this one
  execFileSync(process.execPath, ['--test', 'test/shell.test.js'], { cwd: dir, env, stdio: 'pipe' });
  rmSync(projects, { recursive: true });
});

test('a subdomain or Worker name already in use is refused', () => {
  const projects = temp();
  mkdirSync(join(projects, 'old'));
  writeFileSync(join(projects, 'old', 'wrangler.jsonc'), '{\n  "name": "scout-budget",\n  "routes": [{ "pattern": "budget.pegasusesu.org.uk" }]\n}');
  for (const subdomain of ['budget', 'scout-budget']) assert.throws(() => newProject({ subdomain, title: 'x', projects }), /already used/);
  assert.throws(() => newProject({ subdomain: 'Bad Name', title: 'x', projects }), /lower-case/);
  rmSync(projects, { recursive: true });
});

test("update replaces theme files, leaves the project's own, and spares unsaved work", () => {
  const projects = temp();
  const dir = newProject({ subdomain: 'kit-hire', title: 'Kit hire', projects });
  git(dir, 'init', '-q');
  assert.throws(() => updateProject(dir), /uncommitted/);
  writeFileSync(join(dir, 'public/assets/styles.css'), '/* old */');
  writeFileSync(join(dir, 'public/assets/app.css'), '/* mine */');
  git(dir, 'add', '-A');
  git(dir, 'commit', '-qm', 'start');
  updateProject(dir);
  assert.equal(read(dir, 'public/assets/styles.css'), read(TEMPLATE, 'public/assets/styles.css'));
  assert.equal(read(dir, 'public/assets/app.css'), '/* mine */');
  assert.deepEqual(themedProjects(projects), [dir]);
  rmSync(projects, { recursive: true });
});
