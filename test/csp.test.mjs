import assert from 'node:assert/strict';
import { test } from 'node:test';
import { policyWithNonce, withScriptNonce } from '../lib/csp.mjs';

const POLICY = "default-src 'self'; script-src 'self'; style-src 'self'; frame-ancestors 'none'";
const page = (headers = {}) => new Response('<html></html>', { headers: { 'Content-Type': 'text/html; charset=utf-8', 'Content-Security-Policy': POLICY, ...headers } });

test('the nonce goes into script-src only, and nothing else in the policy changes', () => {
  assert.equal(policyWithNonce(POLICY, 'abc'), "default-src 'self'; script-src 'self' 'nonce-abc'; style-src 'self'; frame-ancestors 'none'");
  assert.equal(policyWithNonce("script-src 'self'", 'abc'), "script-src 'self' 'nonce-abc'");
  assert.equal(policyWithNonce("default-src 'self'", 'abc'), "default-src 'self'", 'no script-src: left alone');
  assert.equal(policyWithNonce("script-src-elem 'self'; script-src 'self'", 'abc'), "script-src-elem 'self'; script-src 'self' 'nonce-abc'");
  assert.equal(policyWithNonce("script-src 'self' 'nonce-xyz'", 'abc'), "script-src 'self' 'nonce-xyz'", 'an existing nonce is kept');
});

test('every HTML response gets its own random nonce, and unsafe-inline is never added', async () => {
  const seen = new Set();
  for (let i = 0; i < 20; i++) {
    const policy = withScriptNonce(page()).headers.get('Content-Security-Policy');
    const found = policy.match(/script-src 'self' 'nonce-([A-Za-z0-9+/=]{22,})'/);
    assert.ok(found, policy);
    seen.add(found[1]);
    assert.doesNotMatch(policy, /unsafe-inline|unsafe-eval/);
  }
  assert.equal(seen.size, 20);
});

test('the page is passed on as it was: body, status and the other headers', async () => {
  const r = withScriptNonce(page({ 'X-Frame-Options': 'DENY' }));
  assert.equal(await r.text(), '<html></html>');
  assert.equal(r.status, 200);
  assert.equal(r.headers.get('X-Frame-Options'), 'DENY');
});

test('files, scripts and responses without a policy are returned untouched', () => {
  const script = new Response('x', { headers: { 'Content-Type': 'text/javascript', 'Content-Security-Policy': POLICY } });
  assert.equal(withScriptNonce(script), script);
  const bare = new Response('<html>', { headers: { 'Content-Type': 'text/html' } });
  assert.equal(withScriptNonce(bare), bare);
});
