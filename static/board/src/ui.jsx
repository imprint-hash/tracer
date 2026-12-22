import { router } from '#bridge';

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
export const nice = (iso) => (iso ? `${Number(iso.slice(8, 10))} ${MONTHS[Number(iso.slice(5, 7)) - 1]}` : '');
export const plural = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`;

const LANGS = { en: 'English', de: 'German', es: 'Spanish', pt: 'Portuguese' };
export const langName = (code) => LANGS[code] || code;

/** Says where a figure or sentence came from. */
const SOURCES = { code: 'Counted by code', ai: 'Read by AI', graph: 'Teamwork Graph', jira: 'Jira links', sample: 'Made-up text' };
export const From = ({ who }) => <span className={`from from-${who}`}>{SOURCES[who]}</span>;

// Sample data has no tickets behind it, so there is nothing to open.
export const Ticket = ({ id }) => (/^(Sample|Change) \d+$/.test(id) ? <b>{id}</b> :
  <button type="button" className="ticket" onClick={() => router.open(`/browse/${id}`)}>{id}</button>
);

export function verdictText(s) {
  const b = s.link.best;
  if (b) return b.strength === 'strong' ? 'Likely connected, not proven' : 'Maybe connected, not proven';
  if (s.link.verdict === 'repair') return 'Probably earlier repairs';
  return 'Not explained yet';
}
export const tone = (s) => (s.link.best ? (s.link.best.strength === 'strong' ? 'hot' : 'warm') : s.link.verdict === 'repair' ? 'cool' : 'plain');
export const DECISION = { open: 'Needs a decision', watching: 'Watching', dismissed: 'Not a problem', investigating: 'Investigating' };
