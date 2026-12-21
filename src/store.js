import { kvs, WhereConditions } from '@forge/kvs';

// Readings are stored in small batches, each under its own key, so two workers
// never overwrite each other and a retried job simply writes the same batch again.
const PREFIX = 'read:';

export async function allReadings() {
  const out = new Map();
  let cursor;
  do {
    let q = kvs.query().where('key', WhereConditions.beginsWith(PREFIX)).limit(100);
    if (cursor) q = q.cursor(cursor);
    const page = await q.getMany();
    for (const { value } of page.results) for (const c of value) out.set(c.id, c);
    cursor = page.nextCursor;
  } while (cursor);
  return [...out.values()].sort((a, b) => a.reported.localeCompare(b.reported) || a.id.localeCompare(b.id));
}

export const saveBatch = (list) => kvs.set(`${PREFIX}${list[0].id}`, list);

export async function clearReadings() {
  for (;;) {
    const page = await kvs.query().where('key', WhereConditions.beginsWith(PREFIX)).limit(100).getMany();
    if (!page.results.length) return;
    for (const { key } of page.results) await kvs.delete(key);
  }
}

const caseKey = (signalId) => `case:${signalId.replace(/[^a-zA-Z0-9_]/g, '.')}`;
export const getCase = (signalId) => kvs.get(caseKey(signalId));
export const setCase = (signalId, value) => kvs.set(caseKey(signalId), { ...value, signalId });
export async function allCases() {
  const page = await kvs.query().where('key', WhereConditions.beginsWith('case:')).limit(100).getMany();
  return Object.fromEntries(page.results.map((r) => [r.value.signalId, r.value]));
}

const DEFAULT_CONFIG = { complaints: 'FC', changes: 'ENG' };
export const getConfig = async () => ({ ...DEFAULT_CONFIG, ...(await kvs.get('config')) });
export const setConfig = (config) => kvs.set('config', config);

export const getJob = async () => (await kvs.get('job')) || null;
export const setJob = (job) => kvs.set('job', { ...job, at: new Date().toISOString() });
