// Small helpers for building the page: elements, icons, headings, form fields, dialogs and toasts.
// Part of website-theme: change it there. Shared menus, save bar and side navigation are in patterns.js.

/**
 * h('button.btn.small', { onclick, disabled: true }, 'Save')
 * Attributes starting "on" are listeners; true/false switch an attribute on or off.
 */
export function h(spec, attrs, ...children) {
  if (attrs && (typeof attrs !== 'object' || attrs instanceof Node || Array.isArray(attrs))) { children.unshift(attrs); attrs = null; }
  const [tag, ...classes] = spec.split('.');
  const el = document.createElement(tag || 'div');
  if (classes.length) el.className = classes.join(' ');
  for (const [k, v] of Object.entries(attrs || {})) {
    if (v == null || v === false) continue;
    if (k.startsWith('on') && typeof v === 'function') el.addEventListener(k.slice(2), v);
    else if (k === 'class') el.className += (el.className ? ' ' : '') + v;
    else if (k === 'value' || k === 'checked' || k === 'disabled' || k === 'selected' || k === 'open') el[k] = v;
    else el.setAttribute(k, v === true ? '' : v);
  }
  add(el, children);
  return el;
}
/** A Lucide icon from the sprite: icon('plus'), icon('house', 'lg'). Give the control itself a text label. */
export function icon(name, extra = '') {
  const NS = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(NS, 'svg');
  svg.setAttribute('class', 'icon' + (extra ? ' ' + extra : ''));
  svg.setAttribute('aria-hidden', 'true');
  const use = document.createElementNS(NS, 'use');
  use.setAttribute('href', '/assets/theme/icons.svg#' + name);
  svg.append(use);
  return svg;
}

/**
 * The page's opening: a large heading with its last word in a <span>, which the theme colours
 * purple, then anything else (a description). A one-word heading stays the heading colour, and
 * a closing emoji stays outside the span.
 */
export function pageHead(title, ...rest) {
  const words = title.trim().split(/\s+/);
  const real = words.map((w, i) => (/[\p{L}\p{N}]/u.test(w) ? i : -1)).filter((i) => i >= 0);
  const last = real.length > 1 ? real[real.length - 1] : -1;
  const text = words.map((w, i) => [i ? ' ' : '', i === last ? h('span', w) : w]);
  return h('div.page-head', h('div', h('h1', { tabindex: '-1' }, text), ...rest));
}

function add(el, children) {
  for (const c of children) {
    if (c == null || c === false) continue;
    if (Array.isArray(c)) add(el, c);
    else el.append(c instanceof Node ? c : document.createTextNode(String(c)));
  }
}
/** Replaces what is inside `el`. Like h(), it leaves out null and false and flattens lists. */
export function put(el, ...children) { el.replaceChildren(); add(el, children); return el; }
/** Adds to the end of `el`, with the same rules. */
export function append(el, ...children) { add(el, children); return el; }

export function toast(message, kind = '') {
  // A message raised from an open dialog is shown inside it: the rest of the page is inert and dimmed.
  const open = [...document.querySelectorAll('dialog[open]')].pop();
  let box = open ? open.querySelector(':scope > .toasts') : document.getElementById('toasts');
  if (open && !box) { box = h('div.toasts'); open.append(box); }
  if (!box) return;
  const el = h('p.toast' + (kind ? '.' + kind : ''), { role: kind === 'error' ? 'alert' : 'status' }, message);
  box.append(el);
  setTimeout(() => el.remove(), kind === 'error' ? 9000 : 5000);
}

let uidCount = 0;
export const nextId = (prefix = 'f') => `${prefix}${++uidCount}`;

/** A labelled field. `control` is the input, select or textarea element. */
export function field(label, control, { hint, wide, required, hideLabel } = {}) {
  // A formatted-text box is labelled through the part that is typed in.
  const target = control.editor || control;
  const id = target.id || (target.id = nextId());
  const hintId = hint ? id + '-hint' : null;
  if (hintId) target.setAttribute('aria-describedby', hintId);
  if (required) target.setAttribute('aria-required', 'true');
  const labelEl = control.editor
    ? h('span.field-label' + (hideLabel ? '.sr-only' : ''), { id: id + '-label', onclick: () => target.focus() }, label, required ? h('span.req', { 'aria-hidden': 'true' }, ' *') : null)
    : h('label.field-label' + (hideLabel ? '.sr-only' : ''), { for: id }, label, required ? h('span.req', { 'aria-hidden': 'true' }, ' *') : null);
  if (control.editor) target.setAttribute('aria-labelledby', id + '-label');
  return h('div.field' + (wide ? '.wide' : ''), labelEl, control, hint ? h('span.field-hint', { id: hintId }, hint) : null);
}

/** A row of on/off chips. `options` is [{ id, name }], `selected` an array of ids. */
export function chips(label, options, selected, onChange, { disabled = false, small = false } = {}) {
  const set = new Set(selected);
  const group = h('div.chips' + (small ? '.small' : ''), { role: 'group', 'aria-label': label });
  for (const o of options) {
    const b = h('button.chip', { type: 'button', 'aria-pressed': String(set.has(o.id)), disabled }, o.name);
    b.addEventListener('click', () => {
      if (set.has(o.id)) set.delete(o.id); else set.add(o.id);
      b.setAttribute('aria-pressed', String(set.has(o.id)));
      onChange(options.map((x) => x.id).filter((id) => set.has(id)));
    });
    group.append(b);
  }
  return group;
}

/**
 * Opens a dialog and resolves with whatever `close(value)` is given (undefined if dismissed).
 * build({ close, dialog }) returns { title, body, actions } where actions are buttons.
 */
export function dialog(build, { wide = false } = {}) {
  return new Promise((resolve) => {
    const d = h('dialog.dialog' + (wide ? '.wide' : ''));
    let result;
    const close = (value) => { result = value; d.close(); };
    const { title, body, actions = [], onSubmit, busy: busyLabel } = build({ close, dialog: d });
    const titleId = nextId('dlg');
    d.setAttribute('aria-labelledby', titleId);
    const form = h('form.dialog-form', { method: 'dialog', novalidate: true },
      h('div.dialog-head', h('h2', { id: titleId }, title), h('button.icon-btn', { type: 'button', 'aria-label': 'Close', onclick: () => close() }, icon('x'))),
      h('div.dialog-body', body),
      h('div.dialog-foot', actions));
    // While an async onSubmit runs, its button is switched off (showing `busy`, if given), so a
    // second tap or Enter can't send it twice.
    let running = false;
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      if (!onSubmit || running) return;
      const job = onSubmit();
      if (!job || typeof job.then !== 'function') return;
      running = true;
      const buttons = [...form.querySelectorAll('.dialog-foot button[type=submit]')];
      const labels = buttons.map((b) => b.textContent);
      form.setAttribute('aria-busy', 'true');
      for (const b of buttons) { b.disabled = true; if (busyLabel) b.textContent = busyLabel; }
      try { await job; } finally {
        running = false;
        form.removeAttribute('aria-busy');
        buttons.forEach((b, i) => { b.disabled = false; b.textContent = labels[i]; });
      }
    });
    d.append(form);
    d.addEventListener('close', () => { d.remove(); resolve(result); });
    document.body.append(d);
    d.showModal();
    // Start in the first box to type in. With nothing to type, start on the main button, or
    // on Cancel when the main button deletes something.
    const box = [...form.querySelectorAll('.dialog-body input[type=text], .dialog-body input[type=search], .dialog-body textarea, .dialog-body [contenteditable=true]')].find((el) => !el.disabled);
    const start = box || form.querySelector('.dialog-foot .btn-solid') || form.querySelector('.dialog-foot button');
    if (start) start.focus();
  });
}

export function confirmDialog(title, message, { ok = 'OK', danger = false } = {}) {
  return dialog(({ close }) => ({
    title,
    body: typeof message === 'string' ? h('p', message) : message,
    actions: [
      h('button.btn', { type: 'button', onclick: () => close(false) }, 'Cancel'),
      h('button.btn' + (danger ? '.btn-danger' : '.btn-solid'), { type: 'button', onclick: () => close(true) }, ok),
    ],
  }));
}

/** Makes a textarea grow with its text where the browser can't do that by itself. */
export function autosize(el) {
  if (CSS.supports('field-sizing', 'content')) return el;
  const fit = () => { el.style.height = 'auto'; el.style.height = el.scrollHeight + 2 + 'px'; };
  el.addEventListener('input', fit);
  requestAnimationFrame(fit);
  return el;
}

export function input(type, value, attrs = {}) {
  return h('input.input', { type, value: value ?? '', ...attrs });
}
export function textarea(value, attrs = {}) {
  return autosize(h('textarea.input', { rows: 2, ...attrs, value: value ?? '' }));
}
export function select(options, value, attrs = {}) {
  return h('select.input', attrs, options.map((o) => h('option', { value: o.id, selected: o.id === value }, o.name)));
}

const two = (n) => String(n).padStart(2, '0');
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
/** "12 Nov 2026, 14:05" in the device's own time zone. */
export function niceTime(ms) {
  if (!ms) return '';
  const d = new Date(ms);
  return `${d.getDate()} ${MONTHS[d.getMonth()]} ${d.getFullYear()}, ${two(d.getHours())}:${two(d.getMinutes())}`;
}
/** A value for <input type="datetime-local"> from a time, and back. */
export const toLocalInput = (ms) => { const d = new Date(ms); return `${d.getFullYear()}-${two(d.getMonth() + 1)}-${two(d.getDate())}T${two(d.getHours())}:${two(d.getMinutes())}`; };
export const fromLocalInput = (s) => { const t = new Date(s).getTime(); return Number.isFinite(t) ? t : 0; };

export function saveFile(bytes, name, type) {
  const url = URL.createObjectURL(new Blob([bytes], { type }));
  const a = h('a', { href: url, download: name });
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 60000);
}

export async function copyText(text) {
  try { await navigator.clipboard.writeText(text); toast('Copied.', 'ok'); }
  catch { toast('Couldn’t copy. Select the link and copy it by hand.', 'error'); }
}
