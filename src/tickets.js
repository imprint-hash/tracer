import { PARTS, partKey, partName } from './parts.js';

// How complaints and changes are written in Jira, and read back.
// Vehicle facts sit on their own "Label: value" lines, as a dealer form would send them.

const para = (text) => ({ type: 'paragraph', content: text ? [{ type: 'text', text }] : [] });
export const doc = (lines) => ({ type: 'doc', version: 1, content: lines.map(para) });

/** Flatten Atlassian Document Format to plain lines. */
export function plain(node) {
  if (!node) return '';
  if (node.type === 'text') return node.text || '';
  if (node.type === 'hardBreak') return '\n';
  const inner = (node.content || []).map(plain).join('');
  return ['paragraph', 'heading', 'listItem'].includes(node.type) ? `${inner}\n` : inner;
}

const isDate = (s) => /^\d{4}-\d{2}-\d{2}$/.test(s || '');

function fields(text) {
  const out = {};
  const rest = [];
  for (const line of text.split('\n')) {
    const m = line.match(/^(Model|Built|Reported|Software|Mileage|Source|Part|Models|Effective|Kind|Version):\s*(.+)$/);
    if (m) out[m[1].toLowerCase()] = m[2].trim();
    else if (line.trim()) rest.push(line.trim());
  }
  return { out, rest: rest.join(' ') };
}

export function complaintToIssue(c) {
  const short = c.text.length > 90 ? `${c.text.slice(0, 87)}...` : c.text;
  return {
    summary: short.replace(/\s+/g, ' '),
    description: doc([
      c.text,
      `Model: ${c.model}`, `Built: ${c.built}`, `Reported: ${c.reported}`,
      `Software: ${c.software}`, `Mileage: ${c.mileage}`, `Source: ${c.source}`,
    ]),
  };
}

/** Returns null when the ticket has no usable vehicle facts, so it is skipped and counted. */
export function issueToComplaint(issue) {
  const { out, rest } = fields(plain(issue.fields.description));
  const reported = isDate(out.reported) ? out.reported : (issue.fields.created || '').slice(0, 10);
  if (!out.model || !isDate(out.built) || !isDate(reported)) return null;
  return {
    id: issue.key,
    model: out.model,
    built: out.built,
    reported,
    software: out.software || '',
    mileage: Number(out.mileage) || null,
    source: out.source || 'Unknown',
    text: (rest || issue.fields.summary || '').slice(0, 1200),
  };
}

export function changeToIssue(ch) {
  return {
    summary: ch.title,
    description: doc([
      `Part: ${partName(ch.component)}`, `Models: ${ch.models.join(', ')}`, `Effective: ${ch.effective}`,
      `Kind: ${ch.kind}`, ...(ch.version ? [`Version: ${ch.version}`] : []),
    ]),
  };
}

export function issueToChange(issue) {
  const { out } = fields(plain(issue.fields.description));
  const component = partKey(out.part);
  if (!out.models || !isDate(out.effective) || !(component in PARTS)) return null;
  return {
    key: issue.key,
    issueId: issue.id,
    title: issue.fields.summary,
    component,
    models: out.models.split(',').map((s) => s.trim()),
    effective: out.effective,
    kind: out.kind || 'design',
    version: out.version || null,
  };
}
