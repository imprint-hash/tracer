import test from 'node:test';
import assert from 'node:assert/strict';
import { cleanReadings } from '../src/readings.js';

test('bad or missing model answers become "other" and are marked unread', () => {
  const list = [{ id: 'FC-1' }, { id: 'FC-2' }, { id: 'FC-3' }];
  const out = cleanReadings([{ n: 1, part: 'steering', language: 'de', earlier_body_repair: true, gist: 'Pulls right' }, { n: 2, part: '<script>', language: 'German' }], list);
  assert.deepEqual(out.map((c) => [c.component, c.language, c.priorRepair, c.read]), [['steering', 'de', true, true], ['other', '??', false, true], ['other', '??', false, false]]);
});
