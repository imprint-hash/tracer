import { dayOf, isoOf } from '../engine/stats.js';
import { PHRASES, REPAIR, OPENERS, CLOSERS } from './phrases.js';

// Halden Motors does not exist. Neither do its cars, suppliers or customers.
export const COMPANY = 'Halden Motors';
export const START = '2026-07-01';
export const END = '2026-12-18';
const BUILD_START = '2026-02-01';

export const CHANGES = [
  { ref: 'booster-lot', kind: 'supplier', component: 'brake_booster', models: ['K3', 'K1'], effective: '2026-10-12', title: 'Brake booster: switch to supplier lot BB-2210' },
  { ref: 'ota-42', kind: 'software', component: 'charging', models: ['E5'], effective: '2026-09-08', version: '4.2', title: 'Software 4.2: new charging schedule logic' },
  { ref: 'door-seal', kind: 'design', component: 'door_seal', models: ['K1'], effective: '2026-08-17', title: 'Rear door seal: thinner profile' },
  { ref: 'seat-fabric', kind: 'design', component: 'paint_trim', models: ['K3'], effective: '2026-10-05', title: 'Seat fabric and door trim colours for winter range' },
  { ref: 'exhaust-hanger', kind: 'supplier', component: 'exhaust', models: ['K1'], effective: '2026-05-11', title: 'Exhaust hanger: second supplier approved' },
  { ref: 'ota-41', kind: 'software', component: 'infotainment', models: ['K1', 'K3', 'E5'], effective: '2026-07-20', version: '4.1', title: 'Software 4.1: faster map loading' },
  { ref: 'damper', kind: 'design', component: 'suspension', models: ['K1', 'K3'], effective: '2026-06-22', title: 'Rear damper valve change' },
];

/** What is really wrong in the demo company. The engine never sees this list. */
export const TRUTH = {
  'K3|brake_booster': { kind: 'defect', ref: 'booster-lot', label: 'Soft brake pedal' },
  'E5|charging': { kind: 'defect', ref: 'ota-42', label: 'Charging stops early' },
  'K1|door_seal': { kind: 'defect', ref: 'door-seal', label: 'Rear door leak (slow and faint)' },
  'K1|exhaust': { kind: 'decoy', label: 'Exhaust smell after rear repairs' },
};

/** Small repeatable random generator, so a seed always gives the same company. */
export function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const LANGS = ['en', 'en', 'en', 'de', 'de', 'es', 'es', 'pt'];
const MODELS = ['K1', 'K3', 'E5'];
const SOURCES = ['Dealer', 'Dealer', 'Service centre', 'Owner', 'Owner', 'Roadside assistance'];

function softwareOn(day, r) {
  // Most cars take an update within a few weeks, some never do.
  const took = (date) => day >= dayOf(date) + Math.floor(r() * 25) && r() < 0.88;
  if (took('2026-09-08')) return '4.2';
  if (took('2026-07-20')) return '4.1';
  return '4.0';
}

/**
 * Build one company. `defects: false` gives a company with nothing wrong,
 * which is how false alarms are measured.
 */
export function makeCompany(seed = 7, { defects = true } = {}) {
  const r = rng(seed);
  const pick = (list) => list[Math.floor(r() * list.length)];
  const between = (a, b) => a + Math.floor(r() * (b - a + 1));
  const start = dayOf(START);
  const end = dayOf(END);
  const out = [];

  const add = ({ model, component, reported, built, software, repair }) => {
    const language = pick(LANGS);
    const priorRepair = repair ?? r() < 0.07;
    const text = `${pick(OPENERS[language])}${pick(PHRASES[component][language])}.${priorRepair ? ` ${pick(REPAIR[language])}` : ''}${pick(CLOSERS[language])}`;
    out.push({
      model, component, language, priorRepair, text,
      reported: isoOf(reported),
      built: isoOf(built),
      software: software || softwareOn(reported, r),
      mileage: Math.max(40, Math.round((reported - built) * (20 + r() * 45))),
      source: pick(SOURCES),
    });
  };

  const usual = Object.keys(PHRASES);
  for (let d = start; d <= end; d++) {
    // About 1.3 ordinary complaints a day, spread over every model and part.
    const n = (r() < 0.75 ? 1 : 0) + (r() < 0.4 ? 1 : 0) + (r() < 0.15 ? 1 : 0);
    for (let i = 0; i < n; i++) {
      const model = pick(MODELS);
      let component = pick(usual);
      if (model === 'E5' && component === 'exhaust') component = 'climate';
      if (model !== 'E5' && component === 'charging') component = 'battery_12v';
      add({ model, component, reported: d, built: between(dayOf(BUILD_START), d - 10) });
    }
  }

  if (defects) {
    const spread = (count, make) => { for (let i = 0; i < count; i++) { const c = make(); if (c.reported <= end) add(c); } };
    // Cars built with the new booster lot start failing a few weeks later.
    spread(32, () => {
      const built = between(dayOf('2026-10-12'), dayOf('2026-11-25'));
      return { model: 'K3', component: 'brake_booster', built, reported: built + between(10, 45) };
    });
    // The software hits cars of any age, but only once it is installed.
    spread(26, () => {
      const reported = dayOf('2026-09-08') + between(4, 70);
      return { model: 'E5', component: 'charging', built: between(dayOf(BUILD_START), reported - 20), reported, software: '4.2' };
    });
    // The decoy: any build date, but nearly all repaired after a rear crash.
    spread(18, () => {
      const reported = between(dayOf('2026-09-25'), dayOf('2026-11-20'));
      return { model: 'K1', component: 'exhaust', built: between(dayOf(BUILD_START), reported - 40), reported, repair: r() < 0.88 };
    });
    // A real defect that grows so slowly it is hard to see.
    spread(7, () => {
      const built = between(dayOf('2026-08-17'), dayOf('2026-10-20'));
      return { model: 'K1', component: 'door_seal', built, reported: built + between(15, 80) };
    });
  }

  out.sort((a, b) => a.reported.localeCompare(b.reported));
  return out.map((c, i) => ({ id: `C${i + 1}`, ...c }));
}
