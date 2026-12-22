import { useEffect, useState } from 'react';
import { invoke, rovo } from '#bridge';
import { exposed } from '#core/engine/link.js';
import { partName } from '#core/parts.js';
import { DECISION, From, Ticket, langName, nice, plural, tone, verdictText } from './ui.jsx';

const Cars = ({ hits, total, label }) => (
  <div className="cars">
    <p><b>{hits} of {total}</b> {label}</p>
    <div className="pips" aria-hidden="true">{Array.from({ length: total }, (_, i) => <i key={i} className={i < hits ? 'yes' : ''} />)}</div>
  </div>
);

function supplierDraft(s) {
  const c = s.link.best.change;
  const what = c.kind === 'software' ? `run software ${c.version} or later` : `were built on or after ${c.effective}`;
  return [
    `We have ${s.count} field complaints about the ${partName(s.component).toLowerCase()} on the ${s.model}. ${s.link.best.hits} of those cars ${what}, when this change took effect.`,
    'This is a possible link, not a confirmed cause.',
    'Please share inspection records and any deviations for this change, and tell us which units are affected.',
  ].join('\n');
}

export function SignalDetail({ s, decision, latest, preview, onChanged }) {
  const [form, setForm] = useState(null); // 'supplier' | 'dismiss'
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState(null);
  const [related, setRelated] = useState(null);
  const [all, setAll] = useState(false);
  const [tab, setTab] = useState('evidence');
  const [hasRovo, setHasRovo] = useState(false);
  useEffect(() => { rovo.isEnabled().then((on) => setHasRovo(on === true)).catch(() => {}); }, []);
  const best = s.link.best;
  const repair = s.link.repair;

  useEffect(() => { setForm(null); setNote(null); setAll(false); setTab('evidence'); }, [s.id]);
  useEffect(() => {
    if (!best || preview) { setRelated(null); return undefined; }
    let live = true;
    setRelated('loading');
    invoke('related', { changeKey: best.change.key }).then((r) => live && setRelated(r)).catch(() => live && setRelated('failed'));
    return () => { live = false; };
  }, [best?.change.key, decision?.issueKey]);

  const act = async (name, payload, done) => {
    setBusy(true); setNote(null);
    try { const res = await invoke(name, { signalId: s.id, ...payload }); setForm(null); setNote({ ok: true, text: done(res) }); await onChanged(); }
    catch (e) { setNote({ ok: false, text: e.message }); }
    finally { setBusy(false); }
  };

  const askRovo = async () => {
    setNote(null);
    try {
      await rovo.open({ type: 'forge', agentName: 'Tracer', agentKey: 'tracer-agent', prompt: `What is going on with ${s.title}, and which other models should we check? (signal ${s.id}, as of ${s.asOf})` });
    } catch (e) { setNote({ ok: false, text: `Rovo did not open: ${e.message}` }); }
  };

  const status = decision?.status || 'open';
  const shownTab = tab === 'next' && !s.next.length ? 'evidence' : tab;
  const shown = [...s.complaints].reverse().slice(0, all ? undefined : 4);

  return (
    <article className="detail">
      <header className={`hero ${tone(s)}`}>
        <div>
          <p className="state">{verdictText(s)}</p>
          <h2>{s.title}</h2>
          <p className="sub">{plural(s.count, 'complaint')} in {plural(s.languages.length, 'language')}, {s.lastWeek} in the last 7 days</p>
        </div>
        <dl>
          <div><dt>First flagged</dt><dd>{nice(s.raisedOn)}</dd></div>
          <div><dt>Why</dt><dd>{s.trigger === 'steady' ? 'Slow build-up' : 'Sudden rise'}</dd></div>
          <div><dt>Decision</dt><dd>{DECISION[status]}</dd></div>
        </dl>
        <p className="headline">{s.headline}</p>
        {best && <p className="link">What changed: <Ticket id={best.change.key} /> {best.change.title}, {nice(best.change.effective)}</p>}
      </header>

      {preview && <p className="hint pad">Load this company or read your own tickets to open investigations and decide.</p>}
      {!preview && <div className="actions">
        {decision?.issueKey ? <p>Investigation <Ticket id={decision.issueKey} /> is open.</p> : (
          <>
            <button className="primary" disabled={busy || !latest} onClick={() => act('investigate', {}, (r) => (r.already ? `${r.issueKey} was already open.` : `Opened ${r.issueKey} and linked ${r.linked} of ${r.wanted} tickets. ${r.owner ? `Assigned to ${r.owner}.` : 'Nobody is assigned yet.'}${r.told ? ` ${r.told} now has a comment about it.` : ''}`))}>Open investigation</button>
            <button disabled={busy || !latest} onClick={() => act('decide', { status: status === 'watching' ? 'open' : 'watching' }, () => (status === 'watching' ? 'No longer watching.' : 'Watching this signal.'))}>{status === 'watching' ? 'Stop watching' : 'Watch'}</button>
            <button disabled={busy || !latest} onClick={() => { setForm('dismiss'); setText(''); }}>Not a problem</button>
          </>
        )}
        {best && <button disabled={busy || !latest} onClick={() => { setForm('supplier'); setText(supplierDraft(s)); }}>{best.change.kind === 'supplier' ? 'Ask supplier' : 'Ask change owner'}</button>}
        {hasRovo && <button className="quiet" onClick={askRovo}>Ask Rovo</button>}
        <p className="hint">{latest ? 'Tracer suggests. You decide.' : 'Move to the latest day to decide.'}</p>
      </div>}
      {form && (
        <form className="form" onSubmit={(e) => { e.preventDefault(); if (form === 'dismiss') act('decide', { status: 'dismissed', reason: text }, () => 'Marked as not a problem.'); else act('askSupplier', { text }, (r) => `Comment added to ${r.key}.`); }}>
          <label htmlFor="t">{form === 'dismiss' ? 'Why is this not a concern?' : `Comment to add on ${best.change.key}`}</label>
          <textarea id="t" rows={form === 'dismiss' ? 2 : 6} value={text} onChange={(e) => setText(e.target.value)} required />
          <div><button className="primary" disabled={busy || !text.trim()}>{form === 'dismiss' ? 'Mark as not a problem' : 'Add comment'}</button><button type="button" onClick={() => setForm(null)}>Cancel</button></div>
        </form>
      )}
      {note && <p role="status" className={note.ok ? 'note' : 'note bad'}>{note.text}</p>}

      <div className="tabs" role="tablist" aria-label="Signal details">{[['evidence', 'Evidence'], ...(s.next.length ? [['next', `Who is next? ${s.next.map((n) => n.model).join(', ')}`]] : []), ['said', `What drivers said (${s.count})`]].map(([k, t]) => <button key={k} role="tab" aria-selected={shownTab === k} onClick={() => setTab(k)}>{t}</button>)}</div>

      {shownTab === 'evidence' && <section>
        <h3>Why we think so <From who="code" /></h3>
        {best && <div className="compare">
          <Cars hits={best.hits} total={best.total} label={best.change.kind === 'software' ? `run software ${best.change.version} or later` : `built since ${nice(best.change.effective)}`} />
          <Cars hits={best.controlHits} total={best.controlTotal} label={`among other ${s.model} complaints`} />
        </div>}
        {!best && <div className="compare">
          <Cars hits={repair.hits} total={repair.total} label="had an earlier body repair" />
          <Cars hits={repair.controlHits} total={repair.controlTotal} label={`among other ${s.model} complaints`} />
        </div>}
        <div className="cols">
          <div><h4>What fits</h4><ul>{s.link.evidence.for.map((e) => <li key={e}>{e}</li>)}{!s.link.evidence.for.length && <li>Nothing yet.</li>}</ul></div>
          <div><h4>What does not fit</h4><ul>{s.link.evidence.against.map((e) => <li key={e}>{e}</li>)}</ul></div>
        </div>
        {s.link.ruledOut.length > 0 && <details><summary>{plural(s.link.ruledOut.length, 'other change')} we checked</summary><ul>{s.link.ruledOut.map((c) => <li key={c.change.key}><Ticket id={c.change.key} /> {c.change.title}. {c.sameComponent ? `${c.hits} of ${c.total} cars have it, which is not unusual enough.` : 'It changed a different part.'}</li>)}</ul></details>}
      </section>}

      {shownTab === 'next' && <section>
        <h3>Who is next? <From who="code" /></h3>
        <p>{best.change.key} also went into {s.next.map((n) => n.model).join(' and ')}. Check these cars before more drivers are affected.</p>
        <ul className="next">{s.next.map((n) => (
          <li key={n.model} className={n.samePart ? 'early' : ''}>
            <b>{n.model}</b>
            <p>{n.samePart ? `${plural(n.samePart, 'complaint')} about the same part already.` : 'No complaints about this part yet.'}</p>
            <p className="muted">{n.seen ? `${plural(n.seen, 'car')} with this change in the complaints so far.` : 'No car with this change in the complaints so far.'} Quiet does not mean safe.</p>
          </li>))}
        </ul>
      </section>}

      {shownTab === 'said' && <section>
        <h3>What drivers said <From who={preview ? 'sample' : 'ai'} /></h3>
        <ul className="said">{shown.map((c) => (
          <li key={c.id}>
            {!preview && <p className="gist">{c.gist || 'No summary.'}</p>}
            <p className="original" lang={c.language}>{c.text}</p>
            <p className="meta"><Ticket id={c.id} /><span>{nice(c.reported)}</span><span>{langName(c.language)}</span><span>built {nice(c.built)}</span>{best && <span>{`${exposed(c, best.change) ? 'has the new' : 'has the old'} ${best.change.kind === 'software' ? 'software' : 'part'}`}</span>}</p>
          </li>))}
        </ul>
        {s.complaints.length > 4 && <button className="quiet" onClick={() => setAll(!all)}>{all ? 'Show fewer' : `Show all ${s.complaints.length}`}</button>}
      </section>}

      {best && !preview && shownTab === 'evidence' && <section>
        <h3>Tickets already linked to {best.change.key} {related?.items && <From who={related.source} />}</h3>
        {related === 'loading' && <p className="muted">Looking up connected work…</p>}
        {related === 'failed' && <p className="muted">Connected work could not be loaded.</p>}
        {related?.items?.length === 0 && <p className="muted">Nothing is linked to this change yet.</p>}
        {related?.items?.length > 0 && <ul className="plainlist">{related.items.map((n) => <li key={n.key}><Ticket id={n.key} /> {n.title}{n.status && <span className="muted">, {n.status}</span>}</li>)}</ul>}
      </section>}
    </article>
  );
}
