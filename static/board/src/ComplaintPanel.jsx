import { useEffect, useState } from 'react';
import { invoke } from '#bridge';
import { board, latestDate } from '#core/analysis.js';
import { partName } from '#core/parts.js';
import { Ticket, plural, tone, verdictText } from './ui.jsx';

/** The small panel on a complaint ticket: is this one alone, or part of something? */
export function ComplaintPanel({ issueKey }) {
  const [state, setState] = useState({});
  useEffect(() => { invoke('board').then((data) => setState({ data })).catch((e) => setState({ error: e.message })); }, []);
  if (state.error) return <p className="panel">{state.error}</p>;
  if (!state.data) return <p className="panel muted">Checking other complaints…</p>;
  const { complaints, changes } = state.data;
  const c = complaints.find((x) => x.id === issueKey);
  if (!c) return <p className="panel">Tracer has not read this ticket.</p>;
  const s = board(complaints, changes, latestDate(complaints)).find((x) => x.complaints.some((y) => y.id === issueKey));
  if (!s) return <div className="panel"><p><b>{partName(c.component)}, {c.model}</b></p><p>Not part of a pattern so far.</p></div>;
  return (
    <div className={`panel ${tone(s)}`}>
      <p><b>{s.title}</b></p>
      <p>One of {plural(s.count, 'similar complaint')}.</p>
      <p>{verdictText(s)}{s.link.best && <>: <Ticket id={s.link.best.change.key} /></>}</p>
    </div>
  );
}
