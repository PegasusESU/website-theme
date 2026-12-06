import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, mkdirSync, readFileSync, writeFileSync, existsSync, rmSync, symlinkSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { buildSprite } from '../scripts/build-icons.mjs';
import { headingHtml, newProject } from '../scripts/new-project.mjs';
import { updateProject, themedProjects } from '../scripts/update-project.mjs';
import { NAME, ROOT, TEMPLATE, THEME, filesUnder, spec } from '../scripts/theme.mjs';
import { sync } from '../lib/sync.mjs';

const temp = () => mkdtempSync(join(tmpdir(), 'theme-'));
const read = (dir, file) => readFileSync(join(dir, file), 'utf8');
const git = (dir, ...args) => execFileSync('git', ['-C', dir, '-c', 'user.name=test', '-c', 'user.email=test@example.invalid', '-c', 'commit.gpgsign=false', ...args]);

/** What `npm install` does for a project, without the network: link this theme in and copy it across. */
function install(dir) {
  mkdirSync(join(dir, 'node_modules'), { recursive: true });
  if (!existsSync(join(dir, 'node_modules', NAME))) symlinkSync(ROOT, join(dir, 'node_modules', NAME));
  sync(dir);
}
function projectTests(dir) {
  const env = { ...process.env };
  delete env.NODE_TEST_CONTEXT; // so the project's tests run as their own run, and a failure fails this one
  execFileSync(process.execPath, ['--test', 'test/theme.test.js', 'test/worker.test.js'], { cwd: dir, env, stdio: 'pipe' });
}

test('the committed icon sprite matches the list and the installed Lucide (npm run icons)', () => {
  assert.equal(readFileSync(join(THEME, 'icons.svg'), 'utf8'), buildSprite());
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
  assert.equal(JSON.parse(read(dir, 'package.json')).devDependencies[NAME], spec());
  assert.match(read(dir, '.gitignore'), /^public\/assets\/theme\/$/m);
  assert.throws(() => projectTests(dir), 'without the theme copied in, the tests fail');
  install(dir);
  projectTests(dir);
  rmSync(projects, { recursive: true });
});

test('a one-word title and a new layout pass the shared checks too', () => {
  const projects = temp();
  const dir = newProject({ subdomain: 'plain', title: 'Plain', layout: 'mobile', focus: 'off', projects });
  assert.doesNotMatch(read(dir, 'public/index.html'), /<h1><span>/);
  install(dir);
  projectTests(dir);
  rmSync(projects, { recursive: true });
});

test('a project with sign-in is wired up and passes the shared checks, which catch mistakes', () => {
  const projects = temp();
  const dir = newProject({ subdomain: 'kit-hire', title: 'Kit hire', signin: true, projects });
  for (const page of ['index.html', 'privacy.html']) {
    const html = readFileSync(join(dir, 'public', page), 'utf8');
    assert.match(html, /id="appbar-account"/, page);
    assert.match(html, /\/assets\/theme\/account\.js/, page);
  }
  for (const file of filesUnder(dir).filter((f) => !/\.(png|woff2)$/.test(f))) assert.doesNotMatch(readFileSync(file, 'utf8'), /\{\{/, file);
  assert.match(read(dir, 'wrangler.jsonc'), /"props": \{ "app": "kit-hire" \}/);
  assert.match(read(dir, 'wrangler.jsonc'), /"run_worker_first": \["\/api\/\*", "\/auth\/\*"\]/);
  assert.match(read(dir, 'public/_headers'), /Referrer-Policy: same-origin/);
  install(dir);
  projectTests(dir);
  execFileSync(process.execPath, ['--test', 'test/signin.test.js'], { cwd: dir, env: { ...process.env, NODE_TEST_CONTEXT: undefined }, stdio: 'pipe' });
  for (const [file, from, to] of [['wrangler.jsonc', '"invocation_logs": false', '"invocation_logs": true'], ['wrangler.jsonc', ', "/auth/*"', ''], ['wrangler.jsonc', '"app": "kit-hire"', '"app": "other"'], ['public/_headers', 'Referrer-Policy: same-origin', 'Referrer-Policy: no-referrer']]) {
    const good = read(dir, file);
    writeFileSync(join(dir, file), good.replace(from, to));
    assert.throws(() => projectTests(dir), `${file}: ${to || 'without ' + from}`);
    writeFileSync(join(dir, file), good);
  }
  rmSync(projects, { recursive: true });
});

test("the starter's own package.json asks for this version of the theme", () => {
  assert.equal(JSON.parse(read(TEMPLATE, 'package.json')).devDependencies[NAME], spec());
});

test('a subdomain or Worker name already in use is refused', () => {
  const projects = temp();
  mkdirSync(join(projects, 'old'));
  writeFileSync(join(projects, 'old', 'wrangler.jsonc'), '{\n  "name": "scout-budget",\n  "routes": [{ "pattern": "budget.pegasusesu.org.uk" }]\n}');
  for (const subdomain of ['budget', 'scout-budget']) assert.throws(() => newProject({ subdomain, title: 'x', projects }), /already used/);
  assert.throws(() => newProject({ subdomain: 'Bad Name', title: 'x', projects }), /lower-case/);
  rmSync(projects, { recursive: true });
});

test('update installs the new version in every project that uses the theme, and spares unsaved work', () => {
  const projects = temp();
  const dir = newProject({ subdomain: 'kit-hire', title: 'Kit hire', projects });
  const asked = [];
  const opts = { wanted: 'github:PegasusESU/website-theme#v9.0.0', install: (d, w) => asked.push([d, w]) };
  git(dir, 'init', '-q');
  assert.throws(() => updateProject(dir, opts), /uncommitted/);
  git(dir, 'add', '-A');
  git(dir, 'commit', '-qm', 'start');
  updateProject(dir, opts);
  assert.deepEqual(asked, [[dir, opts.wanted]]);
  assert.deepEqual(themedProjects(projects), [dir]);
  rmSync(projects, { recursive: true });
});

test('the heading puts the last word in purple, leaving a closing emoji outside, and a lone word plain', () => {
  assert.equal(headingHtml('Christmas meal choices 🎄'), 'Christmas meal <span>choices</span> 🎄');
  assert.equal(headingHtml('Risks'), 'Risks');
  assert.equal(headingHtml('Risks 🎄'), 'Risks 🎄');
  assert.equal(headingHtml('Kit & <hire>'), 'Kit &amp; <span>&lt;hire&gt;</span>');
});

test('the layout is saved with the project, and copying the theme keeps pages in step with it', () => {
  const projects = temp();
  const dir = newProject({ subdomain: 'kit-hire', title: 'Kit hire', layout: 'mobile', eyebrow: 'For Explorers', projects });
  assert.equal(JSON.parse(read(dir, 'theme.json')).layout, 'mobile');
  assert.match(read(dir, 'public/index.html'), /data-layout="mobile"[\s\S]*For Explorers[\s\S]*Kit <span>hire<\/span>/);
  const plain = newProject({ subdomain: 'plain', title: 'Plain', projects });
  assert.doesNotMatch(read(plain, 'public/index.html'), /class="eyebrow"/, 'no eyebrow unless asked for');
  writeFileSync(join(dir, 'theme.json'), JSON.stringify({ layout: 'desktop', focus: 'off' }));
  install(dir);
  for (const page of ['public/index.html', 'public/privacy.html']) assert.match(read(dir, page), /<html lang="en-GB" data-layout="desktop" data-focus="off">/);
  writeFileSync(join(dir, 'theme.json'), JSON.stringify({ focus: 'maybe' }));
  assert.throws(() => sync(dir), /on or off/);
  assert.throws(() => newProject({ subdomain: 'other', title: 'x', focus: 'maybe', projects }), /on or off/);
  assert.throws(() => newProject({ subdomain: 'other', title: 'x', layout: 'wide', projects }), /desktop or mobile/);
  rmSync(projects, { recursive: true });
});
