import { detect, replay } from './engine/detect.js';
import { headline, linkSignal, otherModels } from './engine/link.js';
import { dayOf, isoOf } from './engine/stats.js';
import { partName } from './parts.js';

export const latestDate = (complaints) => complaints.reduce((m, c) => (c.reported > m ? c.reported : m), '');

/**
 * What the board shows on a given day. A signal stays on the board once raised,
 * because a quality engineer still has to decide on it, and it keeps collecting
 * complaints from the day the first ones in its window came in.
 */
export function board(complaints, changes, asOf, allRaised) {
  const seen = complaints.filter((c) => c.reported <= asOf);
  if (!seen.length) return [];
  const first = seen.reduce((m, c) => (c.reported < m ? c.reported : m), asOf);
  // A replay of the whole period can be reused for any earlier day, because
  // detection on a given day only ever looks at complaints up to that day.
  const raised = allRaised || replay(seen, first, asOf);
  return [...raised.values()].filter((s) => s.asOf <= asOf).map((s) => {
    const mine = seen.filter((c) => c.model === s.model && c.component === s.component && c.reported >= s.firstReported);
    const signal = { ...s, raisedOn: s.asOf, asOf, complaints: mine, count: mine.length };
    const link = linkSignal(signal, seen, changes.filter((c) => c.effective <= asOf));
    return {
      ...signal,
      title: `${partName(s.component)}, ${s.model}`,
      languages: [...new Set(mine.map((c) => c.language))].sort(),
      lastWeek: mine.filter((c) => dayOf(c.reported) > dayOf(asOf) - 7).length,
      link,
      headline: headline(signal, link, partName(s.component)),
      next: otherModels(signal, link, seen),
    };
  }).sort((a, b) => order(a) - order(b) || b.lastWeek - a.lastWeek || b.count - a.count);
}

export function raisedOver(complaints) {
  if (!complaints.length) return new Map();
  const first = complaints.reduce((m, c) => (c.reported < m ? c.reported : m), complaints[0].reported);
  return replay(complaints, first, latestDate(complaints));
}

const order = (s) => ({ change: s.link.best?.strength === 'strong' ? 0 : 1, unexplained: 2, repair: 3 })[s.link.verdict];

export const nextDay = (iso) => isoOf(dayOf(iso) + 1);

/** Compact text form for the Rovo agent and MCP clients. */
export function forAgent(s, decision) {
  const b = s.link.best;
  return {
    signalId: s.id,
    title: s.title,
    summary: s.headline,
    raisedOn: s.raisedOn,
    complaints: s.count,
    lastSevenDays: s.lastWeek,
    languages: s.languages,
    verdict: s.link.verdict,
    possibleLink: b ? { change: b.change.key, title: b.change.title, strength: b.strength } : null,
    otherModelsWithSameChange: s.next.map((n) => ({ model: n.model, complaintsAboutSamePart: n.samePart, exposedCarsSeen: n.seen })),
    decision: decision?.status || 'open',
    investigation: decision?.issueKey || null,
  };
}
