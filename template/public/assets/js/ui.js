// Small helpers for building the page: elements, Lucide icons and toasts.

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
  el.append(...children.flat(Infinity).filter((c) => c != null && c !== false));
  return el;
}

/** A Lucide icon from the sprite: icon('plus'), icon('trash-2', 'lg'). Give the control itself a text label. */
export function icon(name, extra = '') {
  const NS = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(NS, 'svg');
  svg.setAttribute('class', 'icon' + (extra ? ' ' + extra : ''));
  svg.setAttribute('aria-hidden', 'true');
  const use = document.createElementNS(NS, 'use');
  use.setAttribute('href', '/assets/icons.svg#' + name);
  svg.append(use);
  return svg;
}

/** A short message at the foot of the screen. kind: '', 'ok' or 'error'. */
export function toast(message, kind = '') {
  // A message raised from an open dialog is shown inside it: the rest of the page is inert and dimmed.
  const open = [...document.querySelectorAll('dialog[open]')].pop();
  let box = open ? open.querySelector(':scope > .toasts') : document.getElementById('toasts');
  if (open && !box) { box = h('div.toasts'); open.append(box); }
  if (!box) return;
  const el = h('p.toast' + (kind ? '.' + kind : ''), { role: kind === 'error' ? 'alert' : 'status' }, message);
  box.append(el);
  setTimeout(() => el.remove(), kind === 'error' ? 8000 : 4000);
}
