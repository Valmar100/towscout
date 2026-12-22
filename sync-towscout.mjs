// Sync Muse Towed Car Finder cities into TowScout sources.json.
// Existing TowScout entries are preserved untouched (statewide/county/provider
// entries and richer city records stay as-is). Only cities missing from
// TowScout are appended, converted to the TowScout schema.
// Usage: node sync-towscout.mjs <towed-car-finder index.html> <sources.json> <output sources.json>
import { readFileSync, writeFileSync } from 'node:fs';

const [htmlPath, sourcesPath, outPath] = process.argv.slice(2);
if (!htmlPath || !sourcesPath || !outPath) {
  console.error('usage: node sync-towscout.mjs <index.html> <sources.json> <out.json>');
  process.exit(1);
}

const html = readFileSync(htmlPath, 'utf8');
const start = html.indexOf('var cities = [');
if (start < 0) throw new Error('cities array not found');
const end = html.indexOf('\n  ];', start);
const cities = eval(html.slice(start + 'var cities = '.length, end + 4));

const rows = JSON.parse(readFileSync(sourcesPath, 'utf8'));
const norm = (name, state) => {
  let n = name.toLowerCase().replace(/\./g, '').trim();
  if (n === 'new york city') n = 'new york';
  if (n === 'saint paul') n = 'st paul';
  return n + '|' + state;
};
const existing = new Set(rows.filter(r => r.group === 'City').map(r => norm(r.name, r.state)));
const ids = new Set(rows.map(r => r.id));
const slug = s => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

let added = 0, withLookup = 0;
for (const c of cities) {
  if (existing.has(norm(c.city, c.state))) continue;
  const lookup = c.lookup && c.lookup.startsWith('https://') ? c.lookup : null;
  let id = `us-${c.state.toLowerCase()}-${slug(c.city)}`;
  if (ids.has(id)) id = id + '-city';
  ids.add(id);
  const noteParts = [c.route, c.lot ? 'Lot: ' + c.lot : null, c.note,
    c.fees ? 'Fees: ' + c.fees : null, c.docs ? 'Bring: ' + c.docs : null,
    c.auction ? 'Auction: ' + c.auction : null].filter(Boolean);
  rows.push({
    id,
    state: c.state,
    name: c.city,
    group: 'City',
    label: lookup ? 'Official tow lookup' : 'Phone lookup',
    scope: `Towed-vehicle lookup for ${c.city}, ${c.state}, synced from the Towed Car Finder directory. Private-property tows and repossessions may not be covered.`,
    note: noteParts.join(' '),
    status: lookup ? 'Public lookup' : 'Pending',
    url: lookup,
    agency: (c.source && c.source.startsWith('https://')) ? c.source : (lookup || 'https://www.usa.gov/'),
    contacts: c.phone && c.phone !== 'Not verified' ? [[`${c.city} tow line`, c.phone, c.lot || '']] : [],
    inputs: lookup ? 'See lookup' : 'Call with plate or VIN',
    provider: null,
    links: [],
    alias: c.city.toLowerCase(),
    api: null,
  });
  added++;
  if (lookup) withLookup++;
}
writeFileSync(outPath, JSON.stringify(rows, null, 1) + '\n');
console.log(`cities in directory: ${cities.length}; added ${added} (${withLookup} with online lookup); total listings: ${rows.length}`);
