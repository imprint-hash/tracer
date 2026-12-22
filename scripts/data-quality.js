// What does Tracer need from a car maker's data? Same engine and settings, made-up companies 501-600,
// with the data made worse one way at a time. Usage: node scripts/data-quality.js
import { writeFileSync } from 'node:fs';
import { makeCompany, rng, TRUTH, START, END, CHANGES } from '../src/demo/company.js';
import { PHRASES } from '../src/demo/phrases.js';
import { replay } from '../src/engine/detect.js';
import { linkSignal } from '../src/engine/link.js';

const [first, last] = [501, 600];
const parts = Object.keys(PHRASES);
const changes = CHANGES.map((c, i) => ({ ...c, key: `ENG-${i + 1}` }));
const BRAKE = Object.keys(TRUTH).find((k) => TRUTH[k].kind === 'supplier' || /brake/i.test(k));

const wrongPart = (rate) => (list, seed) => {
  const r = rng(seed * 7919);
  return list.map((c) => (r() < rate ? { ...c, component: parts[Math.floor(r() * parts.length)] } : c));
};
const roundTo = { month: (d) => `${d.slice(0, 7)}-01`, quarter: (d) => `${d.slice(0, 5)}${String(Math.floor((d.slice(5, 7) - 1) / 3) * 3 + 1).padStart(2, '0')}-01`, year: (d) => `${d.slice(0, 4)}-01-01` };
const rounded = (unit) => (list, seed) => wrongPart(0.1)(list, seed).map((c) => ({ ...c, built: roundTo[unit](c.built) }));

const SETTINGS = [
  ['Exact build date, 1 in 10 under the wrong part', wrongPart(0.1)],
  ['2 in 10 under the wrong part', wrongPart(0.2)], ['3 in 10 under the wrong part', wrongPart(0.3)], ['5 in 10 under the wrong part', wrongPart(0.5)],
  ['Build month only', rounded('month')], ['Build quarter only', rounded('quarter')], ['Build year only', rounded('year')],
];
const out = SETTINGS.map(([label]) => ({ label, companies: last - first + 1, flagged: 0, rightChange: 0 }));
for (let seed = first; seed <= last; seed++) {
  const company = makeCompany(seed);
  SETTINGS.forEach(([, worsen], i) => {
    const all = worsen(company, seed);
    const s = replay(all.filter((c) => `${c.model}|${c.component}` === BRAKE), START, END).get(BRAKE);
    if (!s) return;
    out[i].flagged++;
    if (linkSignal(s, all, changes).best?.change.ref === TRUTH[BRAKE].ref) out[i].rightChange++;
  });
}
console.table(out);
writeFileSync(new URL('../docs/data-quality.json', import.meta.url), `${JSON.stringify({ ran: new Date().toISOString().slice(0, 10), problem: BRAKE, rows: out }, null, 1)}\n`);
