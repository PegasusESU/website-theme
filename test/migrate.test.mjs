// The migration tools that need no browser, on a tiny made-up project.
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { test } from 'node:test';
import { lostClasses } from '../scripts/migrate/classes.mjs';
import { codeCompare } from '../scripts/migrate/code-compare.mjs';
import { comparePage } from '../scripts/migrate/compare.mjs';
import { shotList } from '../scripts/migrate/pages.mjs';
import config from '../examples/migrate/risks/shots.config.mjs';

const temp = () => mkdtempSync(join(tmpdir(), 'migrate-'));
const write = (dir, file, text) => { mkdirSync(dirname(join(dir, file)), { recursive: true }); writeFileSync(join(dir, file), text); };
const git = (dir, ...a) => execFileSync('git', ['-C', dir, '-c', 'user.name=test', '-c', 'user.email=test@example.invalid', '-c', 'commit.gpgsign=false', ...a]);

/** A project before and after: an old stylesheet replaced by the theme's and app.css. */
function project() {
  const dir = temp();
  git(dir, 'init', '-q');
  write(dir, 'public/assets/styles.css', '.gone { color: red }\n.dropped { color: red }\n.kept { color: red }\n');
  write(dir, 'public/index.html', '<link rel="stylesheet" href="/assets/styles.css"><p class="gone kept">x</p>\n');
  git(dir, 'add', '-A'); git(dir, 'commit', '-qm', 'old');
  rmSync(join(dir, 'public/assets/styles.css'));
  write(dir, 'public/assets/app.css', '.kept { color: blue }\n');
  write(dir, 'public/index.html', '<link rel="stylesheet" href="/assets/app.css"><p class="gone kept">&lt;x</p>\n');
  git(dir, 'add', '-A'); git(dir, 'commit', '-qm', 'new');
  write(dir, 'public/assets/theme/styles.css', '.btn { color: red }\n');
  return dir;
}

test('classes: finds a class that lost its style but is still used', () => {
  assert.deepEqual(lostClasses(project(), { old: 'HEAD~1' }), { gone: ['gone', 'dropped'], used: ['gone'] });
});

test('code-compare: counts old and new, and writes the summary, differences and patch', () => {
  const dir = project(), out = temp();
  const { rows } = codeCompare(dir, out, { old: 'HEAD~1', notes: '## What moved\n\nThe look.' });
  assert.deepEqual(rows, [['public/assets/styles.css', 3, 0], ['public/assets/app.css', 0, 1]]);
  assert.match(readFileSync(join(out, 'CODE-COMPARISON.md'), 'utf8'), /What moved/);
  assert.match(readFileSync(join(out, 'code-diff.html'), 'utf8'), /class="add">\.kept \{ color: blue \}/);
  assert.match(readFileSync(join(out, 'code.patch'), 'utf8'), /^diff --git/);
});

test('compare: groups the pictures, and says which side one is missing from', () => {
  const dir = temp();
  write(dir, 'before/privacy.png', ''); write(dir, 'after/privacy.png', ''); write(dir, 'after/extra.png', '');
  const html = comparePage(dir, config);
  assert.match(html, /Other pages[^]*privacy[^]*>Other<\/h2>[^]*extra[^]*no before screenshot/);
});

test('the example config lists each picture once', () => {
  assert.equal(shotList(config).length, 38);
});
