// The version line (theme/footer.js) is for administrators only.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { existsSync, readFileSync } from 'node:fs';
import { chromium } from 'playwright-core';

const script = readFileSync(new URL('../theme/footer.js', import.meta.url), 'utf8');
const PAGE = '<!doctype html><span id="sitefoot-version"></span><script src="/footer.js"></script>';
const browserPath = [process.env.CHROME_PATH, '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', '/usr/bin/google-chrome'].find((p) => p && existsSync(p));

test('only an administrator sees which release is running', { skip: !browserPath && 'no Chrome here' }, async (t) => {
  let user; // undefined: a tool without sign-in
  const server = createServer((req, res) => {
    const json = (status, body) => { res.writeHead(status, { 'Content-Type': 'application/json' }); res.end(JSON.stringify(body)); };
    if (req.url === '/api/version') return json(200, { version: '1.2.3' });
    if (req.url === '/auth/me') return user === undefined ? json(404, {}) : json(200, { user });
    res.writeHead(200, { 'Content-Type': req.url === '/footer.js' ? 'text/javascript' : 'text/html' });
    res.end(req.url === '/footer.js' ? script : PAGE);
  });
  await new Promise((done) => server.listen(0, '127.0.0.1', done));
  const browser = await chromium.launch({ executablePath: browserPath });
  t.after(async () => { await browser.close(); server.close(); });
  const page = await browser.newPage();

  async function line(who) {
    user = who;
    await page.goto(`http://127.0.0.1:${server.address().port}/`, { waitUntil: 'networkidle' });
    return page.locator('#sitefoot-version').textContent();
  }

  assert.equal(await line({ isLeader: true, roles: ['admin'] }), 'Version 1.2.3');
  assert.equal(await line({ isLeader: true, roles: [] }), '');
  assert.equal(await line({ isLeader: false, roles: ['admin'] }), '');
  assert.equal(await line(null), '');
  assert.equal(await line(undefined), '');
});
