// Turns a project's screenshot config into the list of pictures to take.
const SIZES = { desktop: { width: 1280, height: 900 }, phone: { width: 390, height: 844 } };

/**
 * A page in the config is { name, path, act?, once?, phone?, viewport?, max?, signedOut?, allow? }.
 * By default it is taken four times (desktop and phone, light and dark). `once: true` takes it
 * once, in light, on desktop (or on a phone with `phone: true`).
 */
export function shotList(config) {
  const out = [];
  for (const group of config.groups) {
    for (const page of group.pages) {
      const variants = page.once ? [[page.phone ? 'phone' : 'desktop', 'light']] : ['desktop', 'phone'].flatMap((s) => ['light', 'dark'].map((c) => [s, c]));
      for (const [size, scheme] of variants) {
        out.push({ ...page, group: group.title, file: page.once ? page.name : `${page.name}-${size}-${scheme}`, size: SIZES[size], scheme });
      }
    }
  }
  const seen = new Set();
  for (const s of out) { if (seen.has(s.file)) throw new Error(`Two pictures would be called ${s.file}.`); seen.add(s.file); }
  return out;
}
