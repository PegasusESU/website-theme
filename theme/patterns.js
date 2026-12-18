// Patterns more than one tool needs: a dropdown menu, a bar for unsaved or unpublished changes,
// and a list of a page's parts down the side. Their styles are in styles.css. Part of website-theme.
import { h, put } from './ui.js';

/**
 * A button that shows a list of actions. `items` are { label, onclick, danger } for an action,
 * { label, href } for a link, { label, post } for a form sent to that address, { text } for a line
 * that only says something (`note: true` for a smaller, quieter line), and null for a divider (dividers at the edges are dropped). Pass the same
 * `keep` set when redrawing, and an open menu stays open. `label` may be an element; then give
 * `ariaLabel` to name the button, and `buttonClass` to style it instead of as a small button.
 *
 * A plain button and list, not <details>: Safari on iPhone shut a <details> menu before the tap on
 * its item landed, so the item did nothing. Nothing here depends on focus either, because Safari
 * doesn't focus a button that is tapped. It closes after a choice, on Escape, or on a tap outside.
 */
export function menu(label, items, keep = new Set(), { buttonClass, ariaLabel } = {}) {
  const box = h('div.menu');
  const list = h('div.menu-list', { role: 'menu', hidden: true });
  const toggle = h('button' + (buttonClass ? `.${buttonClass}` : '.btn.small.menu-btn'), { type: 'button', 'aria-haspopup': 'menu', 'aria-expanded': 'false', 'aria-label': ariaLabel }, label);
  const outside = (e) => {
    // A redrawn-away copy just stops listening; the new copy carries on.
    if (!box.isConnected) { document.removeEventListener('pointerdown', outside, true); return; }
    if (!box.contains(e.target)) setOpen(false);
  };
  const keys = (e) => { if (e.key === 'Escape') { setOpen(false); toggle.focus(); } };
  function setOpen(open, remember = true) {
    list.hidden = !open;
    toggle.setAttribute('aria-expanded', String(open));
    if (open) {
      if (remember) keep.add(label);
      // It opens leftwards from the button's right edge; near the left of a phone, open rightwards.
      list.classList.remove('from-left');
      if (list.getBoundingClientRect().left < 8) list.classList.add('from-left');
      document.addEventListener('pointerdown', outside, true);
      box.addEventListener('keydown', keys);
    } else {
      if (remember) keep.delete(label);
      document.removeEventListener('pointerdown', outside, true);
      box.removeEventListener('keydown', keys);
    }
  }
  toggle.addEventListener('click', () => setOpen(list.hidden));
  // Drop dividers at the edges, and runs of them, left by actions that don't apply here.
  const trimmed = items.filter((x, i) => x || (items[i - 1] && items.slice(i + 1).some(Boolean)));
  for (const item of trimmed) {
    if (!item) { list.append(h('hr.menu-divider')); continue; }
    const spec = '.menu-item' + (item.danger ? '.danger' : '');
    // `note` is a smaller, quieter line under a label (for example what is left of an allowance).
    if (item.text) list.append(h(item.note ? 'p.menu-note' : 'p.menu-label', { role: 'none' }, item.text));
    else if (item.href) list.append(h('a' + spec, { href: item.href, role: 'menuitem', onclick: () => setOpen(false) }, item.label));
    else if (item.post) list.append(h('form', { method: 'post', action: item.post, role: 'none' }, h('button' + spec, { type: 'submit', role: 'menuitem' }, item.label)));
    else list.append(h('button' + spec, { type: 'button', role: 'menuitem', onclick: () => { setOpen(false); item.onclick(); } }, item.label));
  }
  box.append(toggle, list);
  // Reopened after a redraw. The old copy has gone from the page, so its listener is dropped too.
  if (keep.has(label)) queueMicrotask(() => { if (box.isConnected) setOpen(true, false); });
  return box;
}

/**
 * A bar along the bottom of the screen while there is something to save or publish. Put `el` on
 * the page, call show(message, ...buttons) or hide(), and hide() when leaving the page.
 */
export function saveBar(label = 'Unsaved changes') {
  const el = h('div.save-bar', { role: 'region', 'aria-label': label, hidden: true });
  return {
    el,
    show(message, ...actions) {
      el.hidden = false;
      document.body.classList.add('has-save-bar');
      put(el, h('div.save-bar-in', h('p.grow', message), actions));
    },
    hide() {
      el.hidden = true;
      document.body.classList.remove('has-save-bar');
      put(el);
    },
  };
}

/**
 * The list for a .side-nav: `parts` are { id, name, items: [[id, name]] }; `go(part, item)` is
 * called when one is chosen. On a phone it becomes a row of pills.
 */
export function sideNav(parts, current, go) {
  return h('ul.side-parts', parts.map((p) => h('li' + (p.id === current ? '.current' : ''),
    h('button.side-part', { type: 'button', 'aria-current': p.id === current ? 'page' : null, onclick: () => go(p.id) }, p.name),
    p.items?.length ? h('ul.side-items', p.items.map(([id, name]) => h('li', h('button', { type: 'button', onclick: () => go(p.id, id) }, name)))) : null)));
}
