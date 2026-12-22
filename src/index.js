import resolverPackage from '@forge/resolver';
import { route } from '@forge/api';
import { allReadings, allCases, clearReadings, getCase, setCase, getConfig, setConfig, getJob, setJob } from './store.js';
import { allowed, call, readChanges, relatedWork, requirePermission, safeKey, user } from './jira.js';
import { board, forAgent, latestDate } from './analysis.js';
import { openInvestigation } from './investigate.js';
import { queue } from './worker.js';

export { worker, onIssueCreated } from './worker.js';

const CANNOT_SEE = 'You need access to the complaints project to use Tracer.';
const NOT_ADMIN = 'Only an admin of the complaints project can do this.';

/**
 * Before setup, Tracer works from the project it was opened in, so a new site is
 * never locked out. ENG is only a suggestion, and only if this person can see it.
 */
async function currentConfig(context) {
  const saved = await getConfig();
  if (saved) return saved;
  const here = context?.extension?.project?.key;
  if (!here) throw new Error('Tracer is not set up yet. Open it in your complaints project first.');
  const eng = await allowed('ENG', 'BROWSE_PROJECTS').catch(() => false);
  return { complaints: here, changes: eng && here !== 'ENG' ? 'ENG' : '' };
}

async function canSee(context) {
  const config = await currentConfig(context);
  await requirePermission(config.complaints, 'BROWSE_PROJECTS', CANNOT_SEE);
  return config;
}

/** Everything needed to work out the board, limited to what this person may see. */
async function facts(asOf, context) {
  const config = await canSee(context);
  const [complaints, changes] = await Promise.all([allReadings(), config.changes ? readChanges(config.changes) : []]);
  const last = latestDate(complaints);
  const day = /^\d{4}-\d{2}-\d{2}$/.test(asOf || '') && asOf < last ? asOf : last;
  return { config, complaints, changes, day };
}

async function findSignal(signalId, asOf, context) {
  const f = await facts(asOf, context);
  const signals = board(f.complaints, f.changes, f.day);
  return { ...f, signals, signal: signals.find((s) => s.id === signalId) };
}

const STUCK = 10 * 60000;
/** A job that stopped reporting is shown as failed, so nobody is left watching a bar that never moves. */
export function freshJob(job, now = Date.now()) {
  const busy = ['queued', 'loading', 'reading'].includes(job?.state);
  return busy && now - Date.parse(job.at) >= STUCK ? { ...job, state: 'failed', error: 'It took too long. Please try again; tickets already created are not repeated.' } : job;
}

// The package is CommonJS, so its class sits under `default` in an ES module build.
const Resolver = resolverPackage.default ?? resolverPackage;
const r = new Resolver();

r.define('board', async ({ context }) => {
  const { config, complaints, changes } = await facts(null, context);
  const [cases, job, admin] = await Promise.all([allCases(), getJob().then((j) => freshJob(j)), allowed(config.complaints, 'ADMINISTER_PROJECTS').catch(() => false)]);
  return { config, complaints, changes, cases, job, admin, siteUrl: context.siteUrl };
});

r.define('job', async ({ context }) => { await canSee(context); return freshJob(await getJob()); });

r.define('start', async ({ payload, context }) => {
  const config = await currentConfig(context);
  await requirePermission(config.complaints, 'ADMINISTER_PROJECTS', NOT_ADMIN);
  const step = payload.step === 'load' ? 'load' : 'scan';
  if (!config.changes) throw new Error('Choose your engineering changes project in Setup first.');
  if (step === 'load') await requirePermission(config.changes, 'CREATE_ISSUES', `You need permission to create tickets in ${config.changes} to load the demo.`);
  const job = freshJob(await getJob());
  const busy = ['queued', 'loading', 'reading'].includes(job?.state);
  if (busy) return job;
  if (payload.fresh === true) await clearReadings();
  await setConfig({ complaints: config.complaints, changes: config.changes });
  await setJob({ state: 'queued' });
  await queue.push({ body: { step } });
  return getJob();
});

r.define('configure', async ({ payload }) => {
  const next = { complaints: safeKey(payload.complaints), changes: safeKey(payload.changes) };
  const now = await getConfig();
  if (now) await requirePermission(now.complaints, 'ADMINISTER_PROJECTS', NOT_ADMIN);
  await requirePermission(next.complaints, 'ADMINISTER_PROJECTS', NOT_ADMIN);
  await requirePermission(next.changes, 'BROWSE_PROJECTS', `You cannot open the project ${next.changes}.`);
  if (now && next.complaints !== now.complaints) await clearReadings();
  await setConfig(next);
  return next;
});

r.define('decide', async ({ payload, context }) => {
  const config = await canSee(context);
  await requirePermission(config.complaints, 'EDIT_ISSUES', 'You need edit access to the complaints project to decide on a signal.');
  if (!['open', 'watching', 'dismissed'].includes(payload.status)) throw new Error('Unknown decision.');
  const reason = String(payload.reason || '').trim().slice(0, 300);
  if (payload.status === 'dismissed' && !reason) throw new Error('Say why you are dismissing it.');
  const signalId = String(payload.signalId || '').slice(0, 60);
  const old = await getCase(signalId);
  if (old?.issueKey) throw new Error(`${old.issueKey} is already open for this signal.`);
  const value = { status: payload.status, reason, at: new Date().toISOString() };
  await setCase(signalId, value);
  return value;
});

r.define('investigate', async ({ payload, context }) => {
  const { signal, config } = await findSignal(payload.signalId, null, context);
  if (!signal) throw new Error('That signal is no longer on the board.');
  return openInvestigation(signal, config);
});

r.define('askSupplier', async ({ payload, context }) => {
  const { signal } = await findSignal(payload.signalId, null, context);
  const change = signal?.link.best?.change;
  if (!change) throw new Error('There is no linked change to comment on.');
  const text = String(payload.text || '').trim().slice(0, 3000);
  if (!text) throw new Error('The message is empty.');
  await call(user(), route`/rest/api/3/issue/${change.key}/comment`, 'POST', {
    body: { type: 'doc', version: 1, content: text.split('\n').filter(Boolean).map((t) => ({ type: 'paragraph', content: [{ type: 'text', text: t }] })) },
  });
  return { key: change.key };
});

r.define('related', async ({ payload, context }) => {
  const { changes } = await canSee(context);
  if (!changes) return { source: 'graph', items: [] };
  const change = (await readChanges(changes)).find((c) => c.key === payload.changeKey);
  if (!change) return { source: 'graph', items: [] };
  return relatedWork(context.cloudId, change.issueId);
});

export const resolver = r.getDefinitions();

// Rovo and MCP. These run as the person asking and use the same checks as the board.
export async function actionList(payload) {
  const { signals, day, complaints } = await findSignal('', payload.asOf);
  const cases = await allCases();
  return { asOf: day, complaintsRead: complaints.filter((c) => c.reported <= day).length, signals: signals.map((s) => forAgent(s, cases[s.id])) };
}

export async function actionExplain(payload) {
  const { signal, day } = await findSignal(payload.signalId, payload.asOf);
  if (!signal) return { error: 'No such signal on that date. Call list-signals first.' };
  return {
    asOf: day,
    ...forAgent(signal, await getCase(signal.id)),
    evidenceFor: signal.link.evidence.for,
    evidenceAgainst: signal.link.evidence.against,
    ruledOut: signal.link.ruledOut.map((c) => `${c.change.key} ${c.change.title}: ${c.hits} of ${c.total} cars exposed${c.sameComponent ? '' : ', different part'}`),
    samples: signal.complaints.slice(-5).map((c) => ({ key: c.id, reported: c.reported, language: c.language, gist: c.gist })),
  };
}

export async function actionInvestigate(payload, context) {
  const { signal, config } = await findSignal(payload.signalId);
  if (!signal) return { error: 'No such signal. Call list-signals first.' };
  return openInvestigation(signal, config);
}
