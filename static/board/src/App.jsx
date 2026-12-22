import { useCallback, useEffect, useMemo, useState } from 'react';
import { invoke } from '#bridge';
import { board, latestDate, nextDay, raisedOver } from '#core/analysis.js';
import { dayOf, isoOf } from '#core/engine/stats.js';
import { CarStage } from './CarStage.jsx';
import { TraceBoard } from './TraceBoard.jsx';
import { SignalDetail } from './SignalDetail.jsx';
import { Proof } from './Proof.jsx';
import { BUSY, Setup, jobText } from './Setup.jsx';
import { DECISION, nice, plural, tone, verdictText } from './ui.jsx';

const TABS = ['Signals', 'Proof', 'Setup'];

export function App() {
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [tab, setTab] = useState('Signals');
  const [asOf, setAsOf] = useState(null);
  const [selected, setSelected] = useState(null);
  const [playing, setPlaying] = useState(false);
  const [view, setView] = useState('car');

  const load = useCallback(async () => {
    try { setData(await invoke('board')); setError(''); } catch (e) { setError(e.message); }
  }, []);
  useEffect(() => { load(); }, [load]);

  // While tickets are being read, keep the progress line moving.
  const state = data?.job?.state;
  useEffect(() => {
    if (!BUSY.includes(state)) return undefined;
    const t = setInterval(async () => {
      const job = await invoke('job').catch(() => null);
      if (!job) return;
      if (BUSY.includes(job.state)) setData((d) => ({ ...d, job })); else load();
    }, 4000);
    return () => clearInterval(t);
  }, [state, load]);

  const start = async (step) => {
    try { const job = await invoke('start', { step }); setData((d) => ({ ...d, job })); } catch (e) { setError(e.message); }
  };

  const complaints = data?.complaints || [];
  const last = useMemo(() => latestDate(complaints), [complaints]);
  const first = useMemo(() => complaints.reduce((m, c) => (c.reported < m ? c.reported : m), last), [complaints, last]);
  const raised = useMemo(() => raisedOver(complaints), [complaints]);
  const day = asOf && asOf <= last ? asOf : last;
  const signals = useMemo(() => (complaints.length ? board(complaints, data.changes, day, raised) : []), [complaints, data?.changes, day, raised]);
  const current = signals.find((s) => s.id === selected) || signals[0];

  useEffect(() => {
    if (!playing) return undefined;
    if (day >= last) { setPlaying(false); return undefined; }
    const t = setTimeout(() => setAsOf(nextDay(day)), 70);
    return () => clearTimeout(t);
  }, [playing, day, last]);

  if (error && !data) return <main className="empty"><h1>Tracer</h1><p role="alert">{error}</p><button onClick={load}>Try again</button></main>;
  if (!data) return <main className="empty"><p className="muted">Loading complaints…</p></main>;

  const open = signals.filter((s) => (data.cases[s.id]?.status || 'open') === 'open').length;
  return (
    <main>
      <header className="top">
        <h1>Tracer</h1><p className="tagline">Shows you where to look</p>
        <nav aria-label="Tracer">{TABS.map((t) => <button key={t} aria-current={t === tab ? 'page' : undefined} onClick={() => setTab(t)}>{t}</button>)}</nav>
        <p className="muted" role="status">{BUSY.includes(state) || state === 'failed' ? jobText(data.job) : complaints.length ? `${plural(complaints.length, 'complaint')} read` : ''}</p>
      </header>
      {error && <p className="note bad" role="alert">{error}</p>}

      {tab === 'Signals' && !complaints.length && (
        <section className="empty"><h2>No complaints yet</h2><p>{BUSY.includes(state) ? jobText(data.job) : 'Load the demo company, or read the tickets already in this project.'}</p>
          {data.admin && !BUSY.includes(state) && !data.config.changes && <><p>First tell Tracer which project holds your engineering changes.</p><button className="primary" onClick={() => setTab('Setup')}>Open setup</button></>}
          {data.admin && !BUSY.includes(state) && data.config.changes && <div className="actions"><button className="primary" onClick={() => start('load')}>Load demo company</button><button onClick={() => start('scan')}>Read my tickets</button></div>}
        </section>
      )}

      {tab === 'Signals' && complaints.length > 0 && <>
        <section className="stage">
          <div className="stagehead">
            <h2>{signals.length ? `${plural(open, 'open signal')}` : 'All quiet so far'}</h2>
            <div className="switch" role="group" aria-label="View">{[['car', 'On the car'], ['time', 'Over time']].map(([k, t]) => <button key={k} aria-pressed={view === k} onClick={() => setView(k)}>{t}</button>)}</div>
            <div className="scrub">
              <button onClick={() => { if (!playing && day >= last) setAsOf(first); setPlaying(!playing); }}>{playing ? 'Pause' : 'Play'}</button>
              <input type="range" aria-label="Show the board as of" aria-valuetext={nice(day)} min={dayOf(first)} max={dayOf(last)} value={dayOf(day)} onChange={(e) => { setPlaying(false); setAsOf(isoOf(Number(e.target.value))); }} />
              <output>{nice(day)}</output>
            </div>
          </div>
          {view === 'car' && <div className="scroll"><CarStage complaints={complaints} signal={current} signals={signals} asOf={day} onSelect={setSelected} /></div>}
          {view === 'time' && <div className="scroll"><TraceBoard complaints={complaints} changes={data.changes} signals={signals} asOf={day} first={first} last={last} selected={current?.id} onSelect={setSelected} /></div>}
        </section>
        {signals.length > 0 && <div className="work">
          <ul className="list">{signals.map((s) => (
            <li key={s.id}><button className={`card ${tone(s)}`} aria-pressed={s.id === current.id} onClick={() => setSelected(s.id)}>
              <span className="count">{s.count}</span>
              <span><b>{s.title}</b><small>{verdictText(s)}</small><small className="muted">{DECISION[data.cases[s.id]?.status || 'open']}</small></span>
            </button></li>))}
          </ul>
          <SignalDetail s={current} decision={data.cases[current.id]} latest={day === last} onChanged={load} />
        </div>}
      </>}
      {tab === 'Proof' && <Proof complaints={complaints} />}
      {tab === 'Setup' && <Setup data={data} onStart={start} onChanged={load} />}
    </main>
  );
}
