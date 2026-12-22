// Does the linking code pick the change the maker later named?
// Usage: node scripts/links.js <cases.json> [name of the result file in docs]
// Rules: docs/link-test.md (cars dated by model year) and docs/link-test-dated.md (by purchase date)
import { readFileSync, writeFileSync } from 'node:fs';
import { linkSignal } from '../src/engine/link.js';
import { dayOf, isoOf } from '../src/engine/stats.js';

const cases = JSON.parse(readFileSync(process.argv[2], 'utf8'));
const jan = (year) => `${year}-01-01`;
const startOf = (o) => o.begin || jan(o.first);
const sameStart = (a, b) => Math.abs(dayOf(a) - dayOf(b)) <= 31;

/** All complaints on `part` before the recall, handed to the linking code as one signal. */
function run(c, part, changes) {
  const all = c.complaints.map((x) => ({ id: x.id, model: c.model, language: 'en', built: x.built || jan(x.year), reported: x.received, component: x.parts.includes(part) ? part : x.parts[0] || 'other' }));
  const list = all.filter((x) => x.component === part);
  const signal = { model: c.model, component: part, complaints: list, count: list.length, firstReported: list.map((x) => x.reported).sort()[0], asOf: isoOf(dayOf(c.filed) - 1) };
  return { count: list.length, link: linkSignal(signal, all, changes) };
}
const asChange = (o) => ({ key: o.id, models: [], component: o.part, kind: 'design', effective: startOf(o), first: o.first });

const results = []; const falses = [];
for (const c of cases) {
  const log = c.changes.map((o) => ({ ...asChange(o), models: [c.model] }));
  const { count, link } = run(c, c.part, log);
  const best = link.best;
  const samePart = new Set(log.filter((x) => x.component === c.part).map((x) => x.first)).size;
  results.push({ recall: c.recall, model: c.model, part: c.part, firstYear: c.first, filed: c.filed, complaints: count, choices: samePart,
    outcome: !best ? 'none' : sameStart(best.change.effective, startOf(c)) ? 'found' : 'wrong', strength: best?.strength || null, picked: best?.change.effective || null, start: startOf(c),
    hits: best?.hits ?? null, controlHits: best?.controlHits ?? null, controlTotal: best?.controlTotal ?? null });
  const near = (o, part) => o.part === part && Math.abs(dayOf(o.filed) - dayOf(c.filed)) <= 730;
  for (const part of new Set(c.complaints.flatMap((x) => x.parts))) {
    if (part === c.part || !part || part.startsWith('UNKNOWN') || part === 'OTHER' || c.recalled.some((o) => near(o, part))) continue;
    const change = { ...asChange({ id: c.recall, part, first: c.first, begin: c.begin }), models: [c.model] };
    const r = run(c, part, [change]);
    if (r.count >= 10) falses.push({ recall: c.recall, part, strength: r.link.best?.strength || null });
  }
}
const count = (list, f) => list.filter(f).length;
const summary = {
  cases: results.length,
  found: count(results, (r) => r.outcome === 'found'), foundStrong: count(results, (r) => r.outcome === 'found' && r.strength === 'strong'),
  wrong: count(results, (r) => r.outcome === 'wrong'), none: count(results, (r) => r.outcome === 'none'),
  otherParts: falses.length, falseLinks: count(falses, (f) => f.strength), falseStrong: count(falses, (f) => f.strength === 'strong'),
};
console.log(summary);
writeFileSync(new URL(`../docs/${process.argv[3] || 'link-test'}.json`, import.meta.url), `${JSON.stringify({ ran: new Date().toISOString().slice(0, 10), summary, results }, null, 1)}\n`);
