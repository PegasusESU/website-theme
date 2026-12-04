// Serves the starter's files with examples/kitchen-sink.html at /, to look over every part
// in light and dark: npm run preview
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join, normalize, sep } from 'node:path';
import { ROOT, TEMPLATE, THEME } from './theme.mjs';

const PUBLIC = join(TEMPLATE, 'public');
const TYPES = { '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.js': 'text/javascript', '.svg': 'image/svg+xml', '.png': 'image/png', '.woff2': 'font/woff2' };
const CSP = "default-src 'self'; script-src 'self'; style-src 'self'";
const port = Number(process.env.PORT) || 8788;

createServer(async (req, res) => {
  const path = new URL(req.url, 'http://localhost').pathname;
  const [base, rest] = path.startsWith('/assets/theme/') ? [THEME, path.slice('/assets/theme'.length)] : path.startsWith('/examples/') ? [join(ROOT, 'examples'), path.slice('/examples'.length)] : [PUBLIC, path];
  const file = path === '/' ? join(ROOT, 'examples', 'kitchen-sink.html') : normalize(join(base, rest));
  if (path !== '/' && !file.startsWith(base + sep)) { res.writeHead(404).end(); return; }
  try {
    const data = await readFile(file);
    res.writeHead(200, { 'Content-Type': TYPES[extname(file)] || 'application/octet-stream', 'Content-Security-Policy': CSP }).end(data);
  } catch {
    res.writeHead(404).end('Not found');
  }
}).listen(port, '127.0.0.1', () => console.log(`http://localhost:${port}`));
