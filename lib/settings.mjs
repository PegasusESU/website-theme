// A project's saved settings (theme.json), put on each page's <html> tag.
import { existsSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

/** desktop: wide pages. mobile: one narrow column, for forms mostly filled in on phones. */
export const LAYOUTS = ['desktop', 'mobile'];
/** on: the heading's last word is purple. off: it matches the rest of the heading. */
export const FOCUS = ['on', 'off'];

export function settings(dir) {
  const file = join(dir, 'theme.json');
  const saved = existsSync(file) ? JSON.parse(readFileSync(file, 'utf8')) : {};
  const layout = saved.layout || 'desktop';
  if (!LAYOUTS.includes(layout)) throw new Error(`${file}: layout must be ${LAYOUTS.join(' or ')}, not "${layout}".`);
  const focus = saved.focus || 'on';
  if (!FOCUS.includes(focus)) throw new Error(`${file}: focus must be ${FOCUS.join(' or ')}, not "${focus}".`);
  return { layout, focus };
}

/** Pages a Worker builds itself set these on <html> themselves. */
export function applySettings(dir) {
  const { layout, focus } = settings(dir);
  const pages = join(dir, 'public');
  for (const name of readdirSync(pages).filter((f) => f.endsWith('.html'))) {
    const file = join(pages, name);
    const html = readFileSync(file, 'utf8');
    const next = html.replace(/<html\b[^>]*>/, (tag) => `${tag.slice(0, -1).replace(/\s+data-(layout|focus)="[^"]*"/g, '')} data-layout="${layout}" data-focus="${focus}">`);
    if (next !== html) writeFileSync(file, next);
  }
}
