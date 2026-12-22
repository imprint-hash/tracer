import api, { route } from '@forge/api';
import { issueToChange } from './tickets.js';

const JSON_HEADERS = { Accept: 'application/json', 'Content-Type': 'application/json' };

export async function call(as, path, method = 'GET', body) {
  const res = await as.requestJira(path, { method, headers: JSON_HEADERS, ...(body ? { body: JSON.stringify(body) } : {}) });
  const text = await res.text();
  if (!res.ok) {
    const err = new Error(`Jira answered ${res.status}: ${text.slice(0, 300)}`);
    err.status = res.status;
    throw err;
  }
  return text ? JSON.parse(text) : null;
}

export const app = () => api.asApp();
export const user = () => api.asUser();

// Project keys go into JQL, so only accept what Jira itself allows.
export function safeKey(key) {
  if (!/^[A-Z][A-Z0-9_]{1,19}$/.test(key || '')) throw new Error('That is not a valid project key.');
  return key;
}

export async function search(as, jql, fields) {
  const out = [];
  let nextPageToken;
  do {
    const page = await call(as, route`/rest/api/3/search/jql`, 'POST', { jql, fields, maxResults: 100, ...(nextPageToken ? { nextPageToken } : {}) });
    out.push(...page.issues);
    nextPageToken = page.nextPageToken;
  } while (nextPageToken);
  return out;
}

/** Changes are always read as the person looking, so nobody sees a ticket they cannot open. */
export async function readChanges(projectKey) {
  const issues = await search(user(), `project = "${safeKey(projectKey)}" AND labels = engineering-change ORDER BY key`, ['summary', 'description']);
  return issues.map(issueToChange).filter(Boolean);
}

export async function allowed(projectKey, permission) {
  const res = await call(user(), route`/rest/api/3/mypermissions?projectKey=${safeKey(projectKey)}&permissions=${permission}`);
  return res.permissions?.[permission]?.havePermission === true;
}

export async function requirePermission(projectKey, permission, message) {
  let ok = false;
  try { ok = await allowed(projectKey, permission); } catch (e) { if (![400, 403, 404].includes(e.status)) throw e; }
  if (!ok) throw new Error(message);
}

/** First usable ticket type in a project, preferring the names given. */
export async function ticketType(as, projectKey, wanted) {
  const res = await call(as, route`/rest/api/3/issue/createmeta/${projectKey}/issuetypes`);
  const types = (res.issueTypes || []).filter((t) => !t.subtask);
  for (const name of wanted) {
    const hit = types.find((t) => t.name.toLowerCase().includes(name));
    if (hit) return hit.id;
  }
  if (!types.length) throw new Error(`No ticket type available in ${projectKey}`);
  return types[0].id;
}

const relatedQuery = (kinds) => `query Tracer_related($id: ID!) {
  jiraWorkItemHierarchy(id: $id${kinds}, first: 25) {
    edges { node { __typename ... on JiraWorkItem { id } } }
  }
}`;
// The graph answered "In evaluation not implemented yet" to a list of several kinds (22 Dec 2026), so ask in simpler ways.
const RELATED = [relatedQuery(''), relatedQuery(', kinds: [LINKED]')];

/**
 * Work already connected to a change, as the person looking. The Teamwork Graph is asked first.
 * If it cannot answer, Jira's own issue links are used, and `source` says so.
 */
export async function relatedWork(cloudId, issueId) {
  let ids;
  let source = 'graph';
  for (const query of RELATED) {
    try {
      ids = await readRelated(await user().requestTeamworkGraph(query, { id: `ari:cloud:jira:${cloudId}:issue/${issueId}` }));
      break;
    } catch { /* the reason is already logged */ }
  }
  if (!ids) {
    source = 'jira';
    const issue = await call(user(), route`/rest/api/3/issue/${issueId}?fields=issuelinks`);
    ids = [...new Set((issue.fields.issuelinks || []).map((l) => (l.inwardIssue || l.outwardIssue)?.id).filter(Boolean))];
  }
  console.log(`Related work: ${ids.length} from ${source}`);
  if (!ids.length) return { source, items: [] };
  // Jira gives the names, and only for tickets this person can open.
  const issues = await search(user(), `id in (${ids.join(',')}) ORDER BY key`, ['summary', 'status']);
  return { source, items: issues.map((i) => ({ key: i.key, title: i.fields.summary, status: i.fields.status?.name || '' })) };
}

/** The backend call returns a raw response, so the body has to be unpacked. A failure must never look like "nothing linked". */
export async function readRelated(response) {
  const body = await response.json().catch(() => null);
  const problem = !response.ok || !body?.data?.jiraWorkItemHierarchy || body.errors?.length;
  if (problem) {
    const why = body?.errors?.map((e) => e.message).join('; ') || `status ${response.status}`;
    console.error('Teamwork Graph:', why);
    throw new Error(`Teamwork Graph: ${why}`);
  }
  const ids = (body.data.jiraWorkItemHierarchy.edges || []).map((e) => /:issue\/(\d+)$/.exec(e.node?.id || '')?.[1]);
  return [...new Set(ids.filter(Boolean))];
}
