// The name follows the address (theme/theme.js): 1st Stratton on 1ststratton.org.uk, otherwise Pegasus ESU.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { existsSync, readFileSync } from 'node:fs';
import { chromium } from 'playwright-core';

const script = readFileSync(new URL('../theme/theme.js', import.meta.url), 'utf8');
const PAGE = `<!doctype html><html><head><title>Kit hire | Pegasus ESU</title>
<meta name="description" content="Kit hire, a Pegasus ESU tool."><script src="/theme.js"></script></head><body>
<span id="product">Pegasus ESU</span>
<a id="link" href="/" title="More Pegasus ESU tools">Built for Pegasus
  ESU</a>
<p data-brand-keep id="kept">Run by Pegasus ESU</p>
<textarea id="typed">Pegasus ESU</textarea>
<select id="pick"><option>Pegasus ESU</option></select>
<div id="later"></div>
<img id="logo" src="/assets/theme/img/pegasus-esu-white.png" alt="" width="77" height="28">
<p id="scouts">Scouts Pegasus ESU</p><a id="tools" href="https://tools.pegasusesu.org.uk">Tools</a>
<main class="legal-page" id="legal">Run by Pegasus ESU</main></body></html>`;

const browserPath = [process.env.CHROME_PATH, '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', '/usr/bin/google-chrome'].find((p) => p && existsSync(p));

test('the name in the title and on the page follows the address', { skip: !browserPath && 'no Chrome here' }, async (t) => {
  const server = createServer((req, res) => {
    const js = req.url === '/theme.js';
    res.writeHead(200, { 'Content-Type': js ? 'text/javascript' : 'text/html' });
    res.end(js ? script : PAGE);
  });
  await new Promise((done) => server.listen(0, '127.0.0.1', done));
  const browser = await chromium.launch({ executablePath: browserPath, args: ['--host-resolver-rules=MAP * 127.0.0.1'] });
  t.after(async () => { await browser.close(); server.close(); });
  const page = await browser.newPage();

  async function visit(host) {
    await page.goto(`http://${host}:${server.address().port}/`);
    await page.evaluate(() => { document.getElementById('later').innerHTML = '<p>Your Pegasus ESU account</p>'; });
    return page.evaluate(() => ({
      title: document.title,
      description: document.querySelector('meta[name=description]').content,
      product: document.getElementById('product').textContent,
      link: document.getElementById('link').textContent,
      tip: document.getElementById('link').title,
      later: document.getElementById('later').textContent,
      kept: document.getElementById('kept').textContent,
      scouts: document.getElementById('scouts').textContent,
      tools: document.getElementById('tools').href,
      legal: document.getElementById('legal').textContent,
      logo: document.getElementById('logo').getAttribute('src'),
      typed: document.getElementById('typed').value,
      picked: document.getElementById('pick').value,
    }));
  }

  for (const host of ['media.1ststratton.org.uk', '1ststratton.org.uk']) {
    assert.deepEqual(await visit(host), {
      title: 'Kit hire | 1st Stratton',
      description: 'Kit hire, a 1st Stratton tool.',
      product: '1st Stratton',
      link: 'Built for 1st Stratton',
      tip: 'More 1st Stratton tools',
      later: 'Your 1st Stratton account',
      kept: 'Run by Pegasus ESU',
      scouts: '1st Stratton Scouts',
      tools: 'https://tools.1ststratton.org.uk/',
      legal: 'Run by Pegasus ESU',
      logo: '/assets/theme/img/1st-stratton-white.png',
      typed: 'Pegasus ESU',
      picked: 'Pegasus ESU',
    }, host);
  }
  for (const host of ['media.pegasusesu.org.uk', 'localhost', 'not1ststratton.org.uk', '1ststratton.org.uk.evil.example']) {
    const seen = await visit(host);
    assert.equal(seen.title, 'Kit hire | Pegasus ESU', host);
    assert.equal(seen.later, 'Your Pegasus ESU account', host);
    assert.equal(seen.logo, '/assets/theme/img/pegasus-esu-white.png', host);
  }
});
