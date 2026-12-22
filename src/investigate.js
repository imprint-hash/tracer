import { route } from '@forge/api';
import { call, user, ticketType } from './jira.js';
import { getCase, setCase } from './store.js';

const p = (text) => ({ type: 'paragraph', content: [{ type: 'text', text }] });
const h = (text) => ({ type: 'heading', attrs: { level: 3 }, content: [{ type: 'text', text }] });
const ul = (items) => ({ type: 'bulletList', content: items.map((t) => ({ type: 'listItem', content: [p(t)] })) });

/** The 8D report skeleton quality teams already use. Tracer fills in D2 and leaves the rest to people. */
export function eightD(s) {
  const b = s.link.best;
  const quotes = s.complaints.slice(-5).map((c) => `${c.id} (${c.language}): ${c.gist || c.text.slice(0, 120)}`);
  return {
    type: 'doc',
    version: 1,
    content: [
      p(s.headline),
      p(`Opened from Tracer. ${s.count} complaints about ${s.title} between ${s.firstReported} and ${s.asOf}. First flagged on ${s.raisedOn}.`),
      h('D1 Team'), p('To be named.'),
      h('D2 Problem'), ul(quotes),
      h('What fits (a possible link, not proven)'), ul(s.link.evidence.for.length ? s.link.evidence.for : ['None found yet.']),
      h('What does not fit'), ul(s.link.evidence.against),
      h('D3 Containment'), p(s.next.length ? `To be decided by the team. ${b.change.key} also went into ${s.next.map((n) => n.model).join(', ')}, so check those cars too.` : 'To be decided by the team.'),
      h('D4 Root cause'), p(b ? `Not confirmed. Start with ${b.change.key}: ${b.change.title}.` : 'Not confirmed. No matching engineering change was found.'),
      h('D5 to D8'), p('Corrective action, validation, prevention and closure: to be completed.'),
    ],
  };
}

/** Creates the ticket as the person who asked, once per signal. */
export async function openInvestigation(s, config, accountId) {
  const existing = await getCase(s.id);
  if (existing?.issueKey) return { issueKey: existing.issueKey, already: true, linked: 0 };
  const typeId = await ticketType(user(), config.changes, ['task', 'bug']);
  const issue = await call(user(), route`/rest/api/3/issue`, 'POST', {
    fields: {
      project: { key: config.changes },
      issuetype: { id: typeId },
      summary: `8D: ${s.title}, ${s.count} complaints`,
      description: eightD(s),
      labels: ['tracer-investigation'],
    },
  });
  await setCase(s.id, { status: 'investigating', issueKey: issue.key, by: accountId, at: new Date().toISOString() });

  // Links are helpful but not essential: a failed link must not lose the ticket.
  const targets = [...(s.link.best ? [s.link.best.change.key] : []), ...s.complaints.slice(-15).map((c) => c.id)];
  const results = await Promise.allSettled(targets.map((key) => call(user(), route`/rest/api/3/issueLink`, 'POST', {
    type: { name: 'Relates' }, inwardIssue: { key: issue.key }, outwardIssue: { key },
  })));
  const linked = results.filter((r) => r.status === 'fulfilled').length;
  if (linked < targets.length) console.warn(`Linked ${linked} of ${targets.length} tickets to ${issue.key}`);
  return { issueKey: issue.key, already: false, linked, wanted: targets.length };
}
