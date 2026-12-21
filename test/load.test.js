import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

// Loads the real backend with the real Forge packages, so a wrong import fails here.
test('every handler named in the manifest exists', async () => {
  globalThis.__forge_runtime__ = { proxy: { url: 'http://127.0.0.1:1', token: 'test' }, contextAri: 'test', aaid: 'test' };
  globalThis.__forge_fetch__ = async () => { throw new Error('No network in tests'); };
  const backend = await import('../src/index.js');
  const handlers = [...readFileSync('manifest.yml', 'utf8').matchAll(/handler: index\.(\w+)/g)].map((m) => m[1]);
  assert.equal(handlers.length, 6);
  for (const name of handlers) assert.equal(typeof backend[name], 'function', name);
});
