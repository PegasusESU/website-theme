// Spacing is on a 4px base: padding, margin and gap use 0, 1-3px hairlines, or multiples of 4.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';
import { THEME } from '../scripts/theme.mjs';

const css = readFileSync(join(THEME, 'styles.css'), 'utf8');

test('padding, margin and gap in the theme are on the 4px scale', () => {
  const bad = [];
  for (const m of css.matchAll(/(?<![\w-])(padding|margin|gap|row-gap|column-gap)(-[a-z]+)?\s*:\s*([^;}]+)/g)) {
    if (/calc\(|var\(/.test(m[3])) continue;
    for (const px of m[3].matchAll(/(?<![\w.#-])(\d+)px/g)) {
      const n = Number(px[1]);
      if (n > 3 && n % 4) bad.push(`${m[0].trim()}`);
    }
  }
  assert.deepEqual([...new Set(bad)], []);
});

test('the spacing tokens are the documented steps', () => {
  const tokens = [...css.matchAll(/--space-(\d+):\s*(\d+)px/g)].map((m) => [Number(m[1]) * 4, Number(m[2])]);
  assert.equal(tokens.length, 10);
  for (const [expected, actual] of tokens) assert.equal(actual, expected);
});
