// The account button's choices. What it looks like is in examples/kitchen-sink.html.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { accountFrom, accountItems, initials } from '../theme/account.js';

test('initials are the first letters of the first and last names', () => {
  for (const [name, want] of [['Sam Leader', 'SL'], ['  sam  de la cruz ', 'SC'], ['Sam', 'S'], ['Émilie Ångström', 'ÉÅ'], ['Émile Zola', 'ÉZ'], ['Sam (Skip) Leader 🏕️', 'SL'], ['🏕️', ''], ['', ''], [null, '']]) assert.equal(initials(name), want, String(name));
});

const labels = (items) => items.map((i) => (i ? i.label ?? i.text : '-'));
const where = { signIn: '/auth/signin?next=%2F', signOut: '/auth/signout' };

test('signed out offers signing in and account settings', () => {
  const items = accountItems(where);
  assert.deepEqual(labels(items), ['Sign in', 'Account settings']);
  assert.equal(items[1].href, 'https://auth.pegasusesu.org.uk/');
});

test('signed in shows the name, settings and signing out, and admin only for those who may', () => {
  assert.deepEqual(labels(accountItems({ ...where, name: 'Sam' })), ['Sam', 'Account settings', '-', 'Sign out of all tools']);
  const admin = accountItems({ ...where, name: 'Sam', admin: '/admin' });
  assert.deepEqual(labels(admin), ['Sam', 'Account settings', 'Admin', '-', 'Sign out of all tools']);
  assert.equal(admin.at(-1).post, '/auth/signout');
});

test('the menu shows what is left of OSM’s allowance and counts down to the reset', async () => {
  const { accountItems, countdown, rateText } = await import('../theme/account.js');
  assert.equal(countdown(125000), '00:02:05');
  assert.equal(countdown(3725000), '01:02:05');
  assert.equal(countdown(-5), '00:00:00');
  const now = 1_000_000;
  assert.equal(rateText({ limit: 1000, remaining: 940, resetAt: now + 725000 }, now), 'OSM requests left: 940 of 1000 · resets in 00:12:05');
  assert.equal(rateText({ limit: 1000, remaining: 3, resetAt: now - 1 }, now), 'OSM requests left: 1000 of 1000', 'once it resets the allowance is whole again');
  const items = accountItems({ name: 'Sam', signOut: '/o', osmRate: { limit: 1000, remaining: 940, resetAt: Date.now() + 60000 } });
  assert.ok(items.some((i) => i?.text?.startsWith('OSM requests left: 940 of 1000') && i.note === true));
  assert.ok(!accountItems({ name: 'Sam', signOut: '/o' }).some((i) => i?.text?.startsWith('OSM requests')), 'no line when OSM is not in use');
});

test('account settings says which tool it was opened from, by origin only', () => {
  assert.equal(accountFrom('https://auth.pegasusesu.org.uk/', 'https://budget.pegasusesu.org.uk'), 'https://auth.pegasusesu.org.uk/?from=https%3A%2F%2Fbudget.pegasusesu.org.uk');
});
