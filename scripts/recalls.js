// Can the detector see real recalls coming? Rules: docs/recall-test.md
import { writeFileSync } from 'node:fs';
import { replay, monthlyReview } from '../src/engine/detect.js';
import { dayOf, isoOf } from '../src/engine/stats.js';

const CASES = [
  ['honda', 'civic', 2022, 'STEERING', '24V744000'],
  ['jeep', 'grand cherokee', 2015, 'POWER TRAIN', '16V240000'],
  ['toyota', 'prius', 2010, 'SERVICE BRAKES', '10V039000'],
  ['chevrolet', 'cobalt', 2007, 'STEERING', '10V073000'],
  ['chevrolet', 'cobalt', 2007, 'ELECTRICAL SYSTEM', '14V047000'],
  ['kia', 'telluride', 2020, 'EXTERIOR LIGHTING', '24V148000'],
  ['honda', 'odyssey', 2018, 'LATCHES/LOCKS/LINKAGES', '18V795000'],
  ['chevrolet', 'bolt ev', 2019, 'ELECTRICAL SYSTEM', '20V701000'],
  ['hyundai', 'sonata', 2011, 'ENGINE', '15V568000'],
  ['ford', 'escape', 2013, 'ENGINE', '13V583000'],
  ['ford', 'explorer', 2020, 'POWER TRAIN', '20V693000'],
];
const WINDOW = 730;

// Fold NHTSA's sub-components and older names into one top-level name.
const top = (c) => {
  const s = c.trim().toUpperCase().split(':')[0].trim();
  if (s.startsWith('SERVICE BRAKES')) return 'SERVICE BRAKES';
  if (s.startsWith('ENGINE')) return 'ENGINE';
  if (s.startsWith('FUEL')) return 'FUEL SYSTEM';
  return s;
};
const get = async (kind, make, model, year) => {
  const url = `https://api.nhtsa.gov/${kind}/${kind}ByVehicle?make=${encodeURIComponent(make)}&model=${encodeURIComponent(model)}&modelYear=${year}`;
  for (let i = 0; i < 4; i++) {
    const res = await fetch(url, { signal: AbortSignal.timeout(30000) }).catch(() => null);
    if (res?.ok) return (await res.json()).results;
    await new Promise((r) => setTimeout(r, 1500 * (i + 1)));
  }
  throw new Error(`Could not load ${url}`);
};
const usDate = (s) => { const [m, d, y] = s.split('/'); return `${y}-${m.padStart(2, '0')}-${d.padStart(2, '0')}`; };
const dayFirst = (s) => s.split('/').reverse().join('-');

const vehicles = new Map();
for (const [make, model, year] of CASES) vehicles.set(`${make} ${model} ${year}`, [make, model, year]);
const data = new Map(await Promise.all([...vehicles].map(async ([name, v]) => {
  const [complaints, recalls] = await Promise.all([get('complaints', ...v), get('recalls', ...v)]);
  return [name, {
    complaints: complaints.flatMap((c) => [...new Set(String(c.components || '').split(',').map(top).filter(Boolean))].map((component) => ({ id: String(c.odiNumber), model: name, component, language: 'en', reported: usDate(c.dateComplaintFiled) }))),
    recalls: recalls.map((r) => ({ id: r.NHTSACampaignNumber, component: top(r.Component), date: dayFirst(r.ReportReceivedDate) })),
  }];
})));

const cases = [];
let control = 0; let controlFlagged = 0; let controlReview = 0; let controlBoth = 0;
for (const [make, model, year, component, id] of CASES) {
  const name = `${make} ${model} ${year}`;
  const { complaints, recalls } = data.get(name);
  const date = recalls.find((r) => r.id === id).date;
  const from = isoOf(dayOf(date) - WINDOW); const to = isoOf(dayOf(date) - 1);
  const flags = replay(complaints, from, to, { steadyCount: Infinity }); // the detector as it was when the rules were written
  const both = replay(complaints, from, to);
  const review = monthlyReview(complaints, from, to);
  const lead = (iso) => (iso ? dayOf(date) - dayOf(iso) : null);
  const key = `${name}|${component}`;
  cases.push({ vehicle: name, component, recall: id, filed: date,
    complaintsBefore: complaints.filter((c) => c.component === component && c.reported >= from && c.reported <= to).length,
    flagged: flags.get(key)?.asOf || null, lead: lead(flags.get(key)?.asOf), reviewLead: lead(review.get(key)), bothLead: lead(both.get(key)?.asOf) });
  for (const other of new Set(complaints.filter((c) => c.reported >= from && c.reported <= to).map((c) => c.component))) {
    if (other === component || recalls.some((r) => r.component === other && Math.abs(dayOf(r.date) - dayOf(date)) <= WINDOW)) continue;
    control++;
    if (flags.has(`${name}|${other}`)) controlFlagged++;
    if (review.has(`${name}|${other}`)) controlReview++;
    if (both.has(`${name}|${other}`)) controlBoth++;
  }
}
const out = { ran: new Date().toISOString().slice(0, 10), cases, control: { groups: control, flagged: controlFlagged, review: controlReview, both: controlBoth } };
console.table(cases); console.log(out.control);
writeFileSync(new URL('../docs/recall-test.json', import.meta.url), `${JSON.stringify(out, null, 1)}\n`);
