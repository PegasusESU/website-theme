import assert from 'node:assert/strict';
import { test } from 'node:test';
import worker from '../src/worker.js';

test('unknown API addresses are not found', async () => {
  assert.equal((await worker.fetch(new Request('https://x.test/api/nothing'), {})).status, 404);
});
