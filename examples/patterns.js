// Live versions of the shared patterns, for npm run preview.
import { confirmDialog, h, pageHead, put, toast } from '/assets/theme/ui.js';
import { menu, saveBar, sideNav } from '/assets/theme/patterns.js';
import { showAccount } from '/assets/theme/account.js';

const bar = saveBar();
const change = () => bar.show([h('strong', 'Unsaved changes: '), 'Group details.'],
  h('button.btn', { type: 'button', onclick: () => bar.hide() }, 'Undo changes'),
  h('button.btn.btn-solid', { type: 'button', onclick: () => bar.hide() }, 'Save changes'));
document.getElementById('menu-demo').append(
  menu('Actions', [{ label: 'Duplicate', onclick: change }, null, { label: 'Delete', onclick: change, danger: true }]),
  h('button.btn.small', { type: 'button', onclick: change }, 'Show the save bar'));
document.getElementById('bar-demo').append(bar.el);

const PARTS = [{ id: 'account', name: 'Your account', items: [['name', 'Name']] }, { id: 'group', name: 'Your group', items: [['details', 'Details'], ['users', 'Users']] }];
const draw = (part) => {
  put(document.getElementById('side-demo'), sideNav(PARTS, part, draw));
  put(document.getElementById('side-main'), h('div.side-title', h('h2', PARTS.find((p) => p.id === part).name)), h('section.panel', pageHead('One-word', h('p.lede', 'A single word keeps the heading colour.')), pageHead('Two words')));
};
draw('group');

document.getElementById('dialog-demo').addEventListener('click', async () => {
  if (await confirmDialog('Delete this?', 'It can’t be brought back.', { ok: 'Delete', danger: true })) toast('Deleted.', 'ok');
});
document.getElementById('toast-demo').addEventListener('click', () => toast('Saved.', 'ok'));

// The account button, signed out and signed in (here the page says who, instead of /auth/me).
for (const id of ['account-out', 'account-in']) { const el = document.getElementById(id); if (el) showAccount(el); }
