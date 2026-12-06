// COMPONENTS.md names classes, colours and functions; each must still be in the theme.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';
import { ROOT, THEME } from '../scripts/theme.mjs';

const read = (f) => readFileSync(join(ROOT, f), 'utf8');
const css = readFileSync(join(THEME, 'styles.css'), 'utf8');
const doc = read('COMPONENTS.md');
const spans = [...doc.replace(/```[^]*?```/g, '').matchAll(/`([^`\n]+)`/g)].map((m) => m[1]);

test('every class COMPONENTS.md names is styled by the theme', () => {
  const named = spans.filter((s) => !/\.(js|mjs|css|json|md|html|svg)\b|\//.test(s) && /^([a-z]+)?\.[a-z]|^<|class="/i.test(s))
    .flatMap((s) => [...s.replace(/\([^)]*\)/g, '').matchAll(/\.([a-z][\w-]*)|class="([^"]+)"/gi)].flatMap((m) => (m[1] ? [m[1]] : m[2].split(' '))));
  assert.ok(named.length > 40, `only ${named.length} classes found`);
  for (const name of new Set(named)) assert.match(css, new RegExp(`\\.${name}(?![\\w-])`), `.${name}`);
});

test('every function and colour COMPONENTS.md names is in the theme', async () => {
  const source = readFileSync(join(THEME, 'ui.js'), 'utf8') + readFileSync(join(THEME, 'patterns.js'), 'utf8');
  for (const s of spans) {
    const fn = s.match(/^(\w+)\(/);
    if (fn) assert.match(source, new RegExp(`export (async )?(function ${fn[1]}\\b|const ${fn[1]}\\b)`), fn[1]);
    for (const [colour] of s.matchAll(/--[a-z][a-z0-9-]*[a-z0-9]/g)) if (!s.startsWith('npm ') && !s.startsWith('--strip')) assert.ok(css.includes(`${colour}:`), colour);
  }
});
