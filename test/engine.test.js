import test from 'node:test';
import assert from 'node:assert/strict';
import { poissonTail, binomialTail } from '../src/engine/stats.js';
import { detect, replay } from '../src/engine/detect.js';
import { linkSignal, compareVersions, otherModels } from '../src/engine/link.js';
import { makeCompany, CHANGES, START, END } from '../src/demo/company.js';

const changes = CHANGES.map((c, i) => ({ ...c, key: `ENG-${i + 1}` }));
const all = makeCompany(7);
const found = replay(all, START, END);

test('tail probabilities match known values', () => {
  assert.ok(Math.abs(poissonTail(3, 1) - 0.0803) < 0.0001);
  assert.ok(Math.abs(binomialTail(8, 10, 0.5) - 0.0547) < 0.0001);
  assert.equal(binomialTail(0, 5, 0.2), 1);
});

test('versions compare as numbers, not text', () => {
  assert.equal(compareVersions('4.10', '4.2'), 1);
  assert.equal(compareVersions('4.2', '4.2.0'), 0);
});

test('the same seed gives the same company', () => {
  assert.deepEqual(makeCompany(7), all);
});

test('detection never looks at later complaints', () => {
  const day = '2026-11-10';
  const past = all.filter((c) => c.reported <= day);
  assert.deepEqual(detect(all, day).map((s) => [s.id, s.count]), detect(past, day).map((s) => [s.id, s.count]));
});

test('brake signal links to the supplier lot', () => {
  const link = linkSignal(found.get('K3|brake_booster'), all, changes);
  assert.equal(link.best.change.ref, 'booster-lot');
});

test('charging signal links to the software release', () => {
  const link = linkSignal(found.get('E5|charging'), all, changes);
  assert.equal(link.best.change.ref, 'ota-42');
});

test('exhaust smell is explained by repairs, not blamed on a change', () => {
  const link = linkSignal(found.get('K1|exhaust'), all, changes);
  assert.equal(link.verdict, 'repair');
  assert.equal(link.best, null);
});

test('every signal states that timing is not proof', () => {
  for (const s of found.values()) {
    assert.ok(linkSignal(s, all, changes).evidence.against.some((e) => e.includes('cannot prove')));
  }
});

test('a slow problem is raised by the month-end backup, and says so', () => {
  const slow = Array.from({ length: 60 }, (_, i) => ({ id: `S${i}`, model: 'X', component: 'steering', language: 'en', reported: new Date(Date.UTC(2026, 0, 1) + i * 3 * 864e5).toISOString().slice(0, 10) }));
  assert.equal(replay(slow, '2026-04-10', '2026-06-29', { steadyCount: Infinity }).size, 0);
  const s = replay(slow, '2026-04-10', '2026-06-29').get('X|steering');
  assert.equal(s.trigger, 'steady');
  assert.equal(s.asOf, '2026-04-30');
});

test('other models that got the same change are listed, without the flagged one', () => {
  const s = found.get('K3|brake_booster');
  const next = otherModels(s, linkSignal(s, all, changes), all);
  assert.deepEqual(next.map((n) => n.model), ['K1']);
  const none = found.get('K1|exhaust');
  assert.deepEqual(otherModels(none, linkSignal(none, all, changes), all), []);
});

test('the one-line finding uses the right words and never says cause', async () => {
  const { headline } = await import('../src/engine/link.js');
  const best = (kind) => ({ verdict: 'change', best: { hits: 27, total: 30, change: { kind, version: '4.2' } } });
  assert.match(headline({ model: 'K3' }, best('supplier'), 'Brake booster'), /^27 of 30 K3 cars with brake booster complaints were built since the supplier change\. Check that part first\.$/);
  assert.match(headline({ model: 'E5' }, best('software'), 'Charging'), /run software 4\.2 or later\. Check that update first/);
  assert.match(headline({ model: 'K1' }, { verdict: 'repair', repair: { hits: 18, total: 21 } }, 'Exhaust'), /does not look like one of our changes/);
  for (const k of ['supplier', 'design', 'software']) assert.doesNotMatch(headline({ model: 'K3' }, best(k), 'Charging'), /cause/i);
});
