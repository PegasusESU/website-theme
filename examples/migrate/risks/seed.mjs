// Made-up data for screenshots of the risk assessments tool, sent to the LOCAL dev server only:
//   node seed.mjs <project folder>
import { writeFileSync } from 'node:fs';
const W = (await import('node:path')).resolve(process.argv[2]);
const { blankContent, lineFromLibrary } = await import(W + '/public/assets/js/model.js');
const BASE = 'http://localhost:8787';
async function call(method, path, body) {
  const r = await fetch(BASE + '/api/' + path, { method, headers: { 'X-Risks': '1', 'X-Risks-Group': '1', 'Content-Type': 'application/json' }, body: body && JSON.stringify(body) });
  const t = await r.text();
  if (!r.ok) throw new Error(path + ' ' + r.status + ' ' + t.slice(0, 300));
  return JSON.parse(t || '{}');
}
let n = 0;
const op = async (type, id, data) => {
  const { results } = await call('POST', 'ops', { ops: [{ op_id: 'seed' + (++n) + Math.random().toString(36).slice(2, 8), type, id, client_time: Date.now(), data }] });
  if (!results[0].ok) throw new Error(type + ' ' + id + ' ' + JSON.stringify(results[0]).slice(0, 400));
};
await call('GET', 'pull?since=0');
await call('PUT', 'me', { name: 'Sam Taylor' });
const { library } = await call('GET', 'pull?since=0');
function make(type, header, count, from, extra = {}) {
  const doc = blankContent(type);
  Object.assign(doc.header, { sections: ['osm-12'], authors: 'Sam Taylor', leader_in_charge: 'Sam Taylor', young_people: '24', adults: '5', ...header });
  doc.hazards = library.slice(from, from + count).map((item) => ({ ...lineFromLibrary(item), needs_confirming: false, responsible: 'Leader in charge' }));
  return Object.assign(doc, extra);
}
const approve = async (id, doc, on, next) => { await op('a.create', id, { doc }); await op('a.status', id, { to: 'review' }); await op('a.status', id, { to: 'approved', approved_on: on, ...(next && { next_review: next }) }); };

const camp = make('event', { name: 'Summer camp 2027', location: 'Example Activity Centre', date_start: '2027-07-24', date_end: '2027-07-31', accommodation: 'Patrol tents', transport: 'Two minibuses', intouch: 'Home contact rings parents.', permits: 'Centre instructors' }, 6, 0);
camp.hazard_groups = [{ id: 'g1', name: 'On site' }, { id: 'g2', name: 'Travel' }];
camp.hazards.forEach((z, i) => { z.group = i < 4 ? 'g1' : 'g2'; });
camp.if_then = [{ id: 'p1', when: 'A severe weather warning for the site.', then: 'Move sleeping indoors, or go home early.' }];
camp.safeguarding = { ratios: 'Never fewer than the POR minimum.', yellow_card: true, sleeping: 'Adults and young people sleep in separate tents.', notes: '' };
await approve('camp', camp, '2026-11-02');
await op('a.status', 'camp', { to: 'draft' });
camp.header.young_people = '28';
await op('a.save', 'camp', { doc: camp });
await op('a.status', 'camp', { to: 'review' });
await op('a.status', 'camp', { to: 'approved', approved_on: '2026-12-01' });

const games = make('activity', { name: 'Wide games night', location: 'Scout HQ field', date_start: '2026-12-11' }, 3, 6);
games.hazards[0].needs_confirming = true; games.hazards[1].needs_confirming = true;
await op('a.create', 'games', { doc: games });
await op('a.create', 'hike', { doc: make('activity', { name: 'Winter night hike', location: 'Example Woods', date_start: '2026-12-18' }, 4, 9) });
await op('a.status', 'hike', { to: 'review' });
await approve('cooking', make('activity', { name: 'Backwoods cooking evening', location: 'Scout HQ', date_start: '2027-01-08' }, 3, 13), '2025-12-20', '2026-12-20');
await approve('kayak', make('activity', { name: 'Kayaking taster day', location: 'Example Lake', date_start: '2027-05-15' }, 3, 16), '2025-10-01', '2026-10-01');
await approve('fair', make('activity', { name: 'Christmas fair stall', location: 'Village hall', date_start: '2025-12-06' }, 2, 19), '2025-11-20');
await op('a.status', 'fair', { to: 'archived' });
const share = await call('POST', 'assessments/camp/shares', { label: 'Parents' });
writeFileSync(new URL('./ids.json', import.meta.url), JSON.stringify(share));
console.log('seeded', n, JSON.stringify(share).slice(0, 300));
