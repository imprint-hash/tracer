import { useState } from 'react';
import { invoke } from '#bridge';
import { plural } from './ui.jsx';

export const BUSY = ['queued', 'loading', 'reading'];
export function jobText(job) {
  if (!job) return 'Nothing has been read yet.';
  if (job.state === 'queued') return 'Starting…';
  if (job.state === 'loading') return 'Creating the demo tickets in Jira…';
  if (job.state === 'reading') return `Reading complaints: ${job.done} of ${job.total}…`;
  if (job.state === 'failed') return `Stopped: ${job.error}`;
  return `${plural(job.done, 'new complaint')} read last time.${job.skipped ? ` ${plural(job.skipped, 'ticket')} skipped because vehicle details were missing.` : ''}`;
}

export function Setup({ data, onStart, onChanged }) {
  const [c, setC] = useState(data.config);
  const [error, setError] = useState('');
  const busy = BUSY.includes(data.job?.state);
  const save = async (e) => {
    e.preventDefault(); setError('');
    try { await invoke('configure', c); await onChanged(); } catch (err) { setError(err.message); }
  };
  if (!data.admin) return <div className="setup"><h2>Setup</h2><p>Only an admin of the {data.config.complaints} project can change setup.</p></div>;
  return (
    <div className="setup">
      <h2>Setup</h2>
      <section><h3>Complaints</h3><p role="status">{jobText(data.job)}</p>
        <div className="actions"><button className="primary" disabled={busy || !data.config.changes} onClick={() => onStart('scan')}>Read new tickets</button><button disabled={busy || !data.config.changes} onClick={() => onStart('load')}>Load demo company</button></div>
        <p className="muted">The demo adds 309 complaints to {data.config.complaints} and 7 changes to {data.config.changes || 'your changes project'}, labelled tracer-demo.</p>
      </section>
      <form onSubmit={save}><h3>Where to look</h3>
        <label>Complaints project key<input value={c.complaints} onChange={(e) => setC({ ...c, complaints: e.target.value.toUpperCase() })} /></label>
        <label>Engineering changes project key<input value={c.changes} onChange={(e) => setC({ ...c, changes: e.target.value.toUpperCase() })} /></label>
        <button>Save</button>{error && <p className="note bad" role="alert">{error}</p>}
      </form>
    </div>
  );
}
