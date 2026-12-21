// How good is the engine? Settings are chosen on companies 1-100 and reported on
// companies 101-300. A tenth of complaints get the wrong part, to stand in for reading mistakes.
import { makeCompany, rng, TRUTH, START, END, CHANGES } from '../src/demo/company.js';
import { PHRASES } from '../src/demo/phrases.js';
import { replay, monthlyReview, DEFAULTS } from '../src/engine/detect.js';
import { linkSignal } from '../src/engine/link.js';
import { dayOf } from '../src/engine/stats.js';

const parts = Object.keys(PHRASES);
const changes = CHANGES.map((c, i) => ({ ...c, key: `ENG-${i + 1}` }));
const misread = (list, seed, rate = 0.1) => {
  const r = rng(seed * 7919);
  return list.map((c) => (r() < rate ? { ...c, component: parts[Math.floor(r() * parts.length)] } : c));
};
const median = (xs) => { const s = [...xs].sort((a, b) => a - b); return s.length ? s[Math.floor(s.length / 2)] : null; };

export function run(seeds, options) {
  const res = { defects: {}, falseBusy: 0, falseQuiet: 0, baseFalseBusy: 0, baseFalseQuiet: 0, companies: seeds.length };
  for (const k of Object.keys(TRUTH)) res.defects[k] = { caught: 0, rightCause: 0, baseCaught: 0, lead: [] };
  for (const seed of seeds) {
    const all = misread(makeCompany(seed), seed);
    const found = replay(all, START, END, options);
    const base = monthlyReview(all, START, END);
    for (const k of found.keys()) if (!TRUTH[k]) res.falseBusy++;
    for (const k of base.keys()) if (!TRUTH[k]) res.baseFalseBusy++;
    for (const [k, t] of Object.entries(TRUTH)) {
      const d = res.defects[k];
      const s = found.get(k);
      if (base.has(k)) d.baseCaught++;
      if (!s) continue;
      d.caught++;
      const link = linkSignal(s, all, changes);
      const right = t.kind === 'decoy' ? link.verdict !== 'change' : link.best?.change.ref === t.ref;
      if (right) d.rightCause++;
      if (base.has(k)) d.lead.push(dayOf(base.get(k)) - dayOf(s.asOf));
    }
    const quiet = misread(makeCompany(seed, { defects: false }), seed);
    res.falseQuiet += replay(quiet, START, END, options).size;
    res.baseFalseQuiet += monthlyReview(quiet, START, END).size;
  }
  for (const d of Object.values(res.defects)) { d.medianLead = median(d.lead); d.leadCases = d.lead.length; delete d.lead; }
  return res;
}

const range = (a, b) => Array.from({ length: b - a + 1 }, (_, i) => a + i);
if (process.argv.includes('--tune')) {
  for (const maxP of [0.005, 0.002, 0.001, 0.0005, 0.0002])
    for (const minCount of [4, 5, 6]) for (const windowDays of [14, 21, 28]) {
      const x = run(range(1, 100), { maxP, minCount, windowDays });
      console.log(JSON.stringify({ maxP, minCount, windowDays, falseBusy: x.falseBusy, falseQuiet: x.falseQuiet, ...Object.fromEntries(Object.entries(x.defects).map(([k, d]) => [k, `${d.caught}/${d.rightCause}/${d.medianLead}d`])) }));
    }
} else {
  console.log(JSON.stringify({ settings: DEFAULTS, heldOut: run(range(101, 300)) }, null, 1));
}
