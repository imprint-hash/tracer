import test from 'node:test';
import assert from 'node:assert/strict';
import { poissonTail, binomialTail } from '../src/engine/stats.js';
import { detect, replay } from '../src/engine/detect.js';
import { linkSignal, compareVersions } from '../src/engine/link.js';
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
