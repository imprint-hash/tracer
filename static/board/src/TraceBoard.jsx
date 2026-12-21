import { useMemo } from 'react';
import { PARTS } from '#core/parts.js';
import { dayOf, isoOf } from '#core/engine/stats.js';
import { exposed } from '#core/engine/link.js';
import { nice } from './ui.jsx';

const W = 1200;
const LEFT = 118;
const RIGHT = 20;
const TOP = 26;
const LANE = 27;
const parts = Object.keys(PARTS);
const floor = TOP + parts.length * LANE; // where the change markers sit
const H = floor + 66;

const jitter = (id) => { let h = 0; for (const ch of id) h = (h * 31 + ch.charCodeAt(0)) >>> 0; return (h % 1000) / 1000 - 0.5; };

/** Every complaint as a dot. When a group is flagged, a thread runs from the change to the cars exposed to it. */
export function TraceBoard({ complaints, changes, signals, asOf, first, last, selected, onSelect }) {
  const x = (iso) => LEFT + ((dayOf(iso) - dayOf(first)) / Math.max(1, dayOf(last) - dayOf(first))) * (W - LEFT - RIGHT);
  const y = (c) => TOP + parts.indexOf(c.component) * LANE + LANE / 2 + jitter(c.id) * (LANE - 11);
  const flagged = useMemo(() => new Map(signals.flatMap((s) => s.complaints.map((c) => [c.id, s]))), [signals]);
  const months = useMemo(() => {
    const out = [];
    for (let d = dayOf(first); d <= dayOf(last); d++) { const iso = isoOf(d); if (iso.endsWith('-01')) out.push(iso); }
    return out;
  }, [first, last]);
  const shownChanges = changes.filter((c) => c.effective >= first);
  const current = signals.find((s) => s.id === selected);
  const change = current?.link.best?.change;
  const threads = change ? current.complaints.filter((c) => exposed(c, change)) : [];
  const from = change ? Math.max(LEFT, x(change.effective)) : 0;

  return (
    <svg className="board" viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`${complaints.filter((c) => c.reported <= asOf).length} complaints by part up to ${nice(asOf)}. ${signals.length} flagged groups.`}>
      {months.map((m) => (
        <g key={m}><line x1={x(m)} x2={x(m)} y1={TOP} y2={floor} className="grid" /><text x={x(m)} y={16} className="axis">{nice(m).slice(2)}</text></g>
      ))}
      {parts.map((p, i) => {
        const lit = current?.component === p;
        return (
          <g key={p}>
            <line x1={LEFT} x2={W - RIGHT} y1={TOP + (i + 1) * LANE} y2={TOP + (i + 1) * LANE} className="lane" />
            <text x={LEFT - 14} y={TOP + i * LANE + LANE / 2 + 4} className={lit ? 'part lit' : 'part'}>{PARTS[p]}</text>
          </g>
        );
      })}
      {threads.map((c) => {
        const cx = x(c.reported); const cy = y(c); const sy = floor + 14;
        return <path key={c.id} className="thread" d={`M${from},${sy} C${from},${cy + (sy - cy) * 0.35} ${cx - (cx - from) * 0.5},${cy} ${cx},${cy}`} />;
      })}
      {complaints.map((c) => {
        if (c.component === 'other') return null;
        const s = flagged.get(c.id);
        const seen = c.reported <= asOf;
        const cls = !seen ? 'dot later' : s ? `dot flagged ${s.id === selected ? 'on' : ''} ${s.link.verdict}` : 'dot';
        return <circle key={c.id} cx={x(c.reported)} cy={y(c)} r={seen && s ? 4.2 : 2.6} className={cls} onClick={s && seen ? () => onSelect(s.id) : undefined} />;
      })}
      <text x={LEFT - 14} y={floor + 19} className="part">Changes</text>
      {shownChanges.map((c, i) => {
        const cx = x(c.effective); const on = c.key === change?.key;
        return (
          <g key={c.key} className={`change ${on ? 'on' : ''} ${c.effective > asOf ? 'later' : ''}`}>
            <title>{`${c.key}: ${c.title}, ${nice(c.effective)}`}</title>
            <rect x={cx - 5} y={floor + 9} width="10" height="10" transform={`rotate(45 ${cx} ${floor + 14})`} />
            <text x={cx} y={floor + (i % 2 ? 54 : 38)}>{c.key}</text>
          </g>
        );
      })}
      <line x1={x(asOf)} x2={x(asOf)} y1={TOP - 4} y2={floor + 24} className="now" />
    </svg>
  );
}
