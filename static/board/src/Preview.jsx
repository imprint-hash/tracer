import { useState } from 'react';
import { invoke } from '#bridge';
import { makeCompany, CHANGES } from '#core/demo/company.js';
import { BUSY, jobText } from './Setup.jsx';

/**
 * What a new site sees before any ticket is read: the same made-up company the demo
 * loads, worked out in the browser. Nothing is written to Jira and no AI is involved.
 */
export function sample() {
  return {
    complaints: makeCompany(7).map((c, i) => ({ ...c, id: `Sample ${i + 1}`, read: true, gist: '' })),
    changes: CHANGES.map((c, i) => ({ version: null, ...c, key: `Change ${i + 1}` })),
  };
}

function ChangesProject({ config, onChanged }) {
  const [key, setKey] = useState('');
  const [error, setError] = useState('');
  const save = async (e) => {
    e.preventDefault(); setError('');
    try { await invoke('configure', { ...config, changes: key }); await onChanged(); } catch (err) { setError(err.message); }
  };
  return (
    <form className="ask" onSubmit={save}>
      <label htmlFor="changes">Which project holds your engineering changes?</label>
      <input id="changes" placeholder="Key, like ENG" value={key} onChange={(e) => setKey(e.target.value.toUpperCase().trim())} required />
      <button className="primary">Continue</button>
      {error && <p className="note bad" role="alert">{error}</p>}
    </form>
  );
}

export function Banner({ data, onStart, onChanged }) {
  const { job, admin, config } = data;
  const busy = BUSY.includes(job?.state);
  const share = job?.state === 'reading' && job.total ? Math.round((job.done / job.total) * 100) : null;
  return (
    <section className="banner" aria-label="Sample data">
      <div>
        <h2>{busy ? 'Setting up your board' : 'This is a sample company'}</h2>
        <p role="status">{busy || job?.state === 'failed' ? jobText(job)
          : job?.state === 'ready' ? 'No usable complaints were found in this project. Each ticket needs a Model and a Built date in its description.'
            : 'Halden Motors is made up. Look around, then bring it into Jira or use your own tickets.'}</p>
      </div>
      {busy && <div className={share === null ? 'bar waiting' : 'bar'} role="progressbar" aria-label="Progress" aria-valuemin="0" aria-valuemax="100" aria-valuenow={share ?? undefined}><i style={share === null ? undefined : { width: `${Math.max(3, share)}%` }} /></div>}
      {!busy && admin && !config.changes && <ChangesProject config={config} onChanged={onChanged} />}
      {!busy && admin && config.changes && <div className="actions">
        <button className="primary" onClick={() => onStart('load')}>Load demo company</button>
        <button onClick={() => onStart('scan')}>Read my tickets</button>
        <p className="hint">The demo adds 309 complaints to {config.complaints} and 7 changes to {config.changes}.</p>
      </div>}
      {!busy && !admin && <p className="hint">Ask an admin of {config.complaints} to start reading your tickets.</p>}
    </section>
  );
}
