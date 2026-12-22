// Sample data for checking the screen outside Jira. Never part of the real build.
import { makeCompany, CHANGES } from '#core/demo/company.js';

const complaints = makeCompany(7).map((c, i) => ({ ...c, id: `FC-${i + 1}`, read: true, gist: `Sample summary for ${c.component.replace('_', ' ')}` }));
const changes = CHANGES.map((c, i) => ({ version: null, ...c, key: `ENG-${i + 1}`, issueId: String(i) }));
const params = new URLSearchParams(location.search);
const empty = params.has('empty');
const cases = {};
const wait = (v) => new Promise((r) => setTimeout(() => r(structuredClone(v)), 150));

const handlers = {
  board: () => ({ config: { complaints: 'FC', changes: params.has('nokey') ? '' : 'ENG' }, complaints: empty ? [] : complaints, changes, cases, admin: true, siteUrl: '', job: params.has('busy') ? { state: 'reading', done: 120, total: 309 } : empty ? null : { state: 'ready', done: 309, total: 309, skipped: 0, usage: { input: 1, output: 1 } } }),
  job: () => ({ state: 'reading', done: 120, total: 309 }),
  start: () => ({ state: 'queued' }),
  decide: (p) => (cases[p.signalId] = { ...p, at: new Date().toISOString() }),
  investigate: (p) => { cases[p.signalId] = { status: 'investigating', issueKey: 'ENG-8', signalId: p.signalId }; return { issueKey: 'ENG-8', already: false, linked: 16, wanted: 16, owner: 'Sam Reyes', told: 'ENG-1' }; },
  askSupplier: () => ({ key: 'ENG-1' }),
  related: () => ({ source: 'graph', items: [{ key: 'ENG-8', title: '8D: Brake booster, K3, 12 complaints', status: 'To Do' }] }),
  configure: (p) => p,
};
export const invoke = (name, payload = {}) => wait(handlers[name](payload));
export const view = { getContext: async () => ({ extension: params.has('issue') ? { type: 'jira:issueContext', issue: { key: params.get('issue') } } : { type: 'jira:projectPage' } }) };
export const router = { open: async (u) => console.log('open', u) };
export const rovo = { isEnabled: async () => true, open: async () => {} };
