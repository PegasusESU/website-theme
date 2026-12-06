// The account button's choices. What it looks like is in examples/kitchen-sink.html.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { accountItems, initials } from '../theme/account.js';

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
