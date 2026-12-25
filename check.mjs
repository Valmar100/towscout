import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = path => readFileSync(new URL(path, import.meta.url), 'utf8');
const rows = JSON.parse(read('sources.json'));
const ids = new Set();
const states = new Set();
const statuses = new Set(['Public lookup', 'Access limited', 'Unverified', 'Pending', 'Notices', 'Sign-in']);
const groups = new Set(['City', 'County', 'Township', 'Statewide', 'Provider']);
const cityApis = new Map([
  ['us-il-chicago', 'https://data.cityofchicago.org/resource/ygr5-vcbg.json'],
  ['us-va-norfolk-city-impound', 'https://data.norfolk.gov/resource/4dwc-v3t8.json']
]);

assert(Array.isArray(rows) && rows.length);
for (const r of rows) {
  assert.match(r.id, /^[a-z0-9-]+$/);
  assert(!ids.has(r.id), 'Duplicate ID: ' + r.id);
  ids.add(r.id);
  assert.match(r.state, /^[A-Z]{2}$/);
  states.add(r.state);
  assert(groups.has(r.group) && statuses.has(r.status), r.id);
  assert(r.name && r.label && r.scope && r.agency, r.id);
  assert(Array.isArray(r.contacts) && Array.isArray(r.links), r.id);
  if (r.status === 'Public lookup') assert(r.url, r.id);
  if (r.api) assert.equal(r.api, cityApis.get(r.id), 'Review direct query destination: ' + r.id);
  for (const href of [r.agency, r.url, r.api, ...r.links.map(pair => pair[1])]) {
    if (href == null) continue;
    const url = new URL(href);
    assert(url.protocol === 'https:' && !url.username && !url.password, r.id);
  }
}
const dc = states.delete('DC');
console.log(rows.length + ' listings across ' + states.size + ' states' + (dc ? ' and D.C.' : ''));
