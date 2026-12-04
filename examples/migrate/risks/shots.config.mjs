// The risk assessments tool's screenshot list, as used for its move to the theme: copy and adapt.
// First, with `npm run dev` running in the project:  node seed.mjs <project folder>
import { existsSync, readFileSync } from 'node:fs';

const ids = new URL('./ids.json', import.meta.url); // written by seed.mjs; not committed
const token = existsSync(ids) ? JSON.parse(readFileSync(ids)).token : 'run-seed-first';
const deadLink = /\b404\b/;

export default {
  base: 'http://localhost:8787',
  // Any value the Worker will refuse, to see the signed-out pages while DEV_USER_EMAIL is set.
  signedOutCookie: { name: 'risks_session', value: 'x'.repeat(43) },
  upgrade: { path: '/', seed: (page) => page.evaluate(() => localStorage.setItem('pegasus-risks-theme', 'dark')) },
  groups: [
    { title: 'Assessments page', pages: [
      { name: 'assessments', path: '/' },
      { name: 'assessments-no-matches', path: '/', once: true, act: (p) => p.locator('input[type=search]').first().fill('zzzz') },
      { name: 'dialog-new-assessment', path: '/', once: true, viewport: true, act: (p) => p.getByRole('button', { name: /new risk assessment/i }).first().click() },
    ] },
    { title: 'Editing', pages: [
      { name: 'editing', path: '/a/games' },
      { name: 'editing-hazard-open', path: '/a/games', once: true, viewport: true, act: async (p) => {
        const card = p.locator('li.hazard').first();
        await card.waitFor();
        if (await card.evaluate((e) => e.classList.contains('folded'))) await card.locator('.btn.fold').click();
        await card.locator('.rte-area').first().click();
        await card.evaluate((e) => window.scrollTo(0, e.getBoundingClientRect().top + scrollY - 90));
      } },
      { name: 'editing-actions-menu', path: '/a/games', once: true, viewport: true, act: (p) => p.getByRole('button', { name: /^Actions/ }).click() },
      { name: 'editing-approved', path: '/a/camp', once: true },
    ] },
    { title: 'Viewing', pages: [
      { name: 'viewing', path: '/a/camp/preview' },
      { name: 'viewing-old-version', path: '/a/camp/v/1', once: true },
      { name: 'viewing-public-share', path: `/s/${token}`, once: true },
      { name: 'viewing-public-share-phone', path: `/s/${token}`, once: true, phone: true },
    ] },
    { title: 'Admin settings', pages: [
      { name: 'settings-group', path: '/settings?tab=group' },
      { name: 'settings-account', path: '/settings?tab=account', once: true },
      { name: 'settings-configuration', path: '/settings?tab=config', once: true },
      { name: 'settings-backup', path: '/settings?tab=backup', once: true },
      { name: 'settings-unsaved-changes', path: '/settings?tab=group', once: true, viewport: true, act: async (p) => {
        const box = p.locator('.setting input[type=text]').first();
        await box.fill('Test Scout Group (edited)');
        await box.press('Tab');
      } },
      { name: 'settings-side-nav-pick', path: '/settings?tab=account', once: true, viewport: true, act: (p) => p.locator('.side-part', { hasText: 'Configuration' }).click() },
    ] },
    { title: 'Other pages', pages: [
      { name: 'library', path: '/library', once: true },
      { name: 'library-templates', path: '/library?tab=templates', once: true },
      { name: 'signed-out', path: '/', once: true, signedOut: true },
      { name: 'signed-out-phone', path: '/', once: true, signedOut: true, phone: true },
      { name: 'privacy', path: '/privacy', once: true, max: 900 },
      { name: 'whats-new', path: '/whats-new', once: true, max: 900 },
      { name: 'link-review-bad', path: '/review/nope', once: true, viewport: true, allow: deadLink },
      { name: 'link-invite-bad', path: '/invite/nope', once: true, viewport: true, allow: deadLink },
      { name: 'link-share-bad', path: '/s/nope', once: true, viewport: true, allow: deadLink },
    ] },
  ],
};
