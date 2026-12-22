import { useMemo } from 'react';
import { makeCompany, TRUTH, START, END } from '#core/demo/company.js';
import { monthlyReview } from '#core/engine/detect.js';
import { raisedOver } from '#core/analysis.js';
import { dayOf } from '#core/engine/stats.js';
import { partName } from '#core/parts.js';
import backtest from '../../../docs/backtest.json';
import real from '../../../docs/recall-test.json';
import { summary as links } from '../../../docs/link-test.json';
import { summary as dated } from '../../../docs/link-test-dated.json';
import quality from '../../../docs/data-quality.json';
import { From, nice, plural } from './ui.jsx';

// Kinds of car, not brands: the full list with names and recall numbers is in docs/recall-test.md.
const KIND = [[/civic|corolla|cobalt|focus|elantra|sentra|cruze|prius|forte/, 'Compact car'], [/malibu|camry|accord|altima|sonata|fusion|optima|model 3|impala|k5/, 'Mid-size car'],
  [/f-?150|silverado|ram|tundra|tacoma|ranger|colorado|sierra/, 'Pickup'], [/odyssey|sienna|pacifica/, 'Minivan'], [/bolt|leaf|model s/, 'Electric car']];
const kindOf = (vehicle) => `${KIND.find(([re]) => re.test(vehicle))?.[1] || 'SUV'}, ${vehicle.slice(-4)}`;

const id = (c) => [c.model, c.built, c.reported, c.mileage, c.text].join('|');

export function Proof({ complaints }) {
  const demo = useMemo(() => {
    const truth = new Map(makeCompany(7).map((c) => [id(c), c]));
    const mine = complaints.filter((c) => truth.has(id(c)));
    if (mine.length < 100) return null;
    const right = (key) => mine.filter((c) => c[key] === truth.get(id(c))[key]).length;
    const raised = raisedOver(complaints);
    const review = monthlyReview(complaints, START, END);
    return {
      n: mine.length, part: right('component'), language: right('language'), repair: right('priorRepair'),
      rows: Object.entries(TRUTH).map(([key, t]) => ({ key, ...t, flagged: raised.get(key)?.asOf, review: review.get(key) })),
      falseAlarms: [...raised.keys()].filter((k) => !TRUTH[k]).map((k) => { const [m, p] = k.split('|'); return `${partName(p)}, ${m}`; }),
    };
  }, [complaints]);

  const h = backtest.heldOut;
  const share = (a, b) => `${a} of ${b}`;
  return (
    <div className="proof">
      <h2>Does it work?</h2>
      <section>
        <h3>This company</h3>
        {!demo && <p className="muted">This check needs the demo company, because only there do we know what was really wrong.</p>}
        {demo && <>
          <p>Halden Motors is made up, so we know the right answers. The detector does not get them.</p>
          <div className="scroll"><table>
            <thead><tr><th>What was really wrong</th><th>Tracer flagged it</th><th>Monthly review</th><th>Head start</th></tr></thead>
            <tbody>{demo.rows.map((r) => <tr key={r.key}><td>{r.label}</td><td>{r.flagged ? nice(r.flagged) : 'Missed'}</td><td>{r.review ? nice(r.review) : 'Missed'}</td><td>{r.flagged && r.review ? plural(dayOf(r.review) - dayOf(r.flagged), 'day') : r.flagged ? 'Only Tracer' : 'None'}</td></tr>)}</tbody>
          </table></div>
          <p>{demo.falseAlarms.length ? `False alarms: ${demo.falseAlarms.join('; ')}.` : 'No false alarms in this company.'}</p>
          <p className="muted">Monthly review means: open a case when a part on one model gets 10 complaints in a calendar month.</p>
          <h4>Reading accuracy <From who="ai" /></h4>
          <ul className="score"><li><b>{share(demo.part, demo.n)}</b> right part</li><li><b>{share(demo.language, demo.n)}</b> right language</li><li><b>{share(demo.repair, demo.n)}</b> earlier repair spotted correctly</li></ul>
        </>}
      </section>
      <section>
        <h3>{h.companies} simulated companies <From who="code" /></h3>
        <p>Settings were chosen on 100 other companies. One in ten complaints was filed under a random part, to stand in for reading mistakes.</p>
        <div className="scroll"><table>
          <thead><tr><th>Problem</th><th>Flagged</th><th>Right explanation</th><th>Monthly review</th><th>Typical head start</th></tr></thead>
          <tbody>{Object.entries(h.defects).map(([k, d]) => <tr key={k}><td>{TRUTH[k].label}</td><td>{share(d.caught, h.companies)}</td><td>{d.rightCause}</td><td>{d.baseCaught}</td><td>{d.leadCases < 10 ? 'Too few to say' : `${d.medianLead} days`}</td></tr>)}</tbody>
        </table></div>
        <ul>
          <li>Slow problems are mostly missed. The faint door leak was flagged in only {h.defects['K1|door_seal'].caught} of {h.companies}.</li>
          <li>About one false alarm every {Math.round((h.companies * (dayOf(END) - dayOf(START))) / 365 / h.falseQuiet)} years for a company this size. That is {h.falseQuiet} across {h.companies} companies with nothing wrong, against {h.baseFalseQuiet} for the monthly review. Tracer is earlier, and pays for it here.</li>
        </ul>
      </section>
      <section>
        <h3>{real.cases.length} real recalls <From who="code" /></h3>
        <p>We ran the same detector, unchanged, on complaints owners sent to the US safety agency NHTSA, looking at the two years before each recall. The recalls and rules were fixed before we saw any complaints.</p>
        <div className="scroll"><table>
          <thead><tr><th>Vehicle</th><th>Part</th><th>Recall filed</th><th>Tracer, as tested</th><th>Monthly review</th><th>Tracer now</th></tr></thead>
          <tbody>{real.cases.map((c) => <tr key={c.recall}><td>{kindOf(c.vehicle)}</td><td className="vehicle">{c.component.toLowerCase()}</td><td>{nice(c.filed)} {c.filed.slice(0, 4)}</td><td>{c.lead ? `${c.lead} days before` : 'Missed'}</td><td>{c.reviewLead ? `${c.reviewLead} days before` : 'Missed'}</td><td>{c.bothLead ? `${c.bothLead} days before` : 'Missed'}</td></tr>)}</tbody>
        </table></div>
        <ul>
          <li>Tracer flagged {real.cases.filter((c) => c.lead).length} of {real.cases.length} recalled parts before the recall. Parts that were not recalled were flagged {real.control.flagged} times out of {real.control.groups}.</li>
          <li>After seeing this we added the monthly rule to Tracer as a backup. With it, {real.cases.filter((c) => c.bothLead).length} of {real.cases.length} are flagged, and {real.control.both} of {real.control.groups} other parts. That is a fix made after the test, not a fresh result.</li>
          <li>On its own, the monthly review found {real.cases.filter((c) => c.reviewLead).length}, and flagged {real.control.review} of the others. Where both found the problem, Tracer was earlier every time. It missed two that built up slowly.</li>
          <li>For some of these, complaints rose after news coverage or an open investigation. A flag does not mean the maker could have known the cause.</li>
          <li>This tests spotting only. Linking is tested below.</li>
        </ul>
      </section>
      <section>
        <h3>Finding the right change <From who="code" /></h3>
        <p>A recall filing names the part and the affected cars, so real recalls can be an answer key. We tried it twice, with the rules fixed before each run.</p>
        <div className="scroll"><table>
          <thead><tr><th>How cars were dated</th><th>Right change</th><th>Wrong change</th><th>False links on other parts</th></tr></thead>
          <tbody>
            <tr><td>Model year only</td><td>{share(links.found, links.cases)}</td><td>{links.wrong}</td><td>{share(links.falseLinks, links.otherParts)}</td></tr>
            <tr><td>Purchase date</td><td>{share(dated.found, dated.cases)}</td><td>{dated.wrong}</td><td>{share(dated.falseLinks, dated.otherParts)}</td></tr>
          </tbody>
        </table></div>
        <ul>
          <li>With only the model year, it is barely better than chance. With purchase dates, the right change comes up almost twice as often as a false one.</li>
          <li>It is a hint, not an answer. It showed nothing in {dated.none} of the {dated.cases} cases, and links marked strong were no more reliable.</li>
          <li>Give it exact build dates. On {quality.rows[0].companies} made-up companies it named the right change behind the brake problem {quality.rows[0].rightChange} times with them, and {quality.rows.at(-1).rightChange} times with only the year.</li>
        </ul>
      </section>
    </div>
  );
}
