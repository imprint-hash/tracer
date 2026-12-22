import { route } from '@forge/api';
import { Queue } from '@forge/events';
import { app, call, search, safeKey, ticketType } from './jira.js';
import { allReadings, saveBatch, getConfig, getJob, setJob } from './store.js';
import { complaintToIssue, changeToIssue, issueToComplaint } from './tickets.js';
import { readComplaints } from './reader.js';
import { makeCompany, CHANGES } from './demo/company.js';

export const queue = new Queue({ key: 'tracer-work' });
const DEMO_SEED = 7;
const CREATE = 50; // Jira's limit for one bulk create
const READ = 25; // complaints per model call

const chunks = (list, n) => Array.from({ length: Math.ceil(list.length / n) }, (_, i) => list.slice(i * n, (i + 1) * n));
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

/** Create tickets in batches. Each batch has its own label, so a retried job never doubles them. */
async function create(projectKey, tickets, label, wanted) {
  const typeId = await ticketType(app(), projectKey, wanted);
  for (const [i, batch] of chunks(tickets, CREATE).entries()) {
    const mark = `${label}-${i}`;
    const there = await search(app(), `project = "${safeKey(projectKey)}" AND labels = "${mark}"`, ['summary']);
    if (there.length) continue;
    const res = await call(app(), route`/rest/api/3/issue/bulk`, 'POST', {
      issueUpdates: batch.map((t) => ({
        fields: { project: { key: projectKey }, issuetype: { id: typeId }, summary: t.summary, description: t.description, labels: [...t.labels, 'tracer-demo', mark] },
      })),
    });
    if (res.errors?.length) throw new Error(`Jira refused some demo tickets: ${JSON.stringify(res.errors[0]).slice(0, 300)}`);
  }
}

async function load() {
  const config = await getConfig();
  await setJob({ state: 'loading' });
  await create(config.changes, CHANGES.map((c) => ({ ...changeToIssue(c), labels: ['engineering-change'] })), 'tracer-change', ['task']);
  const complaints = makeCompany(DEMO_SEED);
  await create(config.complaints, complaints.map((c) => ({ ...complaintToIssue(c), labels: [] })), 'tracer-complaint', ['service request', 'task', 'request']);
  // Jira search catches up a moment after tickets are created.
  for (let i = 0; i < 12; i++) {
    const n = (await search(app(), `project = "${safeKey(config.complaints)}" AND labels = tracer-demo`, ['summary'])).length;
    if (n >= complaints.length) break;
    await sleep(5000);
  }
  await scan();
}

/** Find tickets that have not been read yet and read them, a few batches at a time. */
async function scan() {
  const config = await getConfig();
  const known = new Set((await allReadings()).filter((c) => c.read).map((c) => c.id));
  const issues = await search(app(), `project = "${safeKey(config.complaints)}" ORDER BY key`, ['summary', 'description', 'created']);
  const fresh = issues.filter((i) => !known.has(i.key)).map(issueToComplaint);
  const todo = fresh.filter(Boolean);
  const skipped = fresh.length - todo.length;
  let done = 0;
  const usage = { input: 0, output: 0 };
  await setJob({ state: 'reading', done, total: todo.length, skipped });
  for (const group of chunks(chunks(todo, READ), 4)) {
    await Promise.all(group.map(async (batch) => {
      const { complaints, usage: u } = await readComplaints(batch);
      usage.input += u?.input_tokens || 0;
      usage.output += u?.output_tokens || 0;
      await saveBatch(complaints);
      done += batch.length;
    }));
    await setJob({ state: 'reading', done, total: todo.length, skipped });
  }
  await setJob({ state: 'ready', done, total: todo.length, skipped, usage });
}

async function readOne(key) {
  const config = await getConfig();
  const issue = await call(app(), route`/rest/api/3/issue/${key}?fields=summary,description,created,project`);
  if (issue.fields.project.key !== config?.complaints) return;
  const complaint = issueToComplaint(issue);
  if (!complaint) return;
  const { complaints } = await readComplaints([complaint]);
  await saveBatch(complaints);
}

export async function worker(event) {
  const { step, key } = event.body;
  try {
    if (step === 'load') await load();
    else if (step === 'scan') await scan();
    else if (step === 'one') await readOne(key);
  } catch (e) {
    console.error(`Step ${step} failed`, e.message, e.context?.responseText || '');
    if (step !== 'one') await setJob({ ...(await getJob()), state: 'failed', error: e.message.slice(0, 300) });
  }
}

export async function onIssueCreated(event) {
  const key = event.issue?.key || '';
  const config = await getConfig();
  if (config && key.startsWith(`${config.complaints}-`)) await queue.push({ body: { step: 'one', key } });
}
