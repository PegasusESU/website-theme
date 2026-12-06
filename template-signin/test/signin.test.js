import assert from 'node:assert/strict';
import { test } from 'node:test';
import worker from '../src/worker.js';

const get = (path, env) => worker.fetch(new Request(`https://{{WORKER}}.pegasusesu.org.uk${path}`), env);

test('nobody signed in gets nothing that needs signing in', async () => {
  assert.equal((await get('/api/hello', { AUTH: {} })).status, 401);
});

test('signing in goes to the Pegasus ESU sign-in as this tool', async () => {
  const to = new URL((await get('/auth/signin', {})).headers.get('Location'));
  assert.equal(to.origin, 'https://auth.pegasusesu.org.uk');
  assert.equal(to.searchParams.get('client_id'), '{{WORKER}}');
});
