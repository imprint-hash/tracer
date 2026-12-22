import { useMemo } from 'react';
import { PARTS, partName } from '#core/parts.js';
import { nice, plural, tone } from './ui.jsx';

// Where each part sits on our own drawing. The car faces left.
const AT = {
  battery_12v: [206, 246], suspension: [262, 262], brake_booster: [322, 236], climate: [366, 204], infotainment: [402, 226],
  steering: [446, 216], door_seal: [567, 214], paint_trim: [672, 226], exhaust: [806, 336], charging: [850, 226],
};
const ELECTRIC = /^E/i;
const BODY = 'M118 324C105 316 100 298 102 276C104 253 113 239 132 229C172 209 242 197 318 187C333 185 341 181 353 173C400 135 442 109 502 99C582 87 690 88 758 108C806 123 842 153 868 183C885 191 895 203 897 223C901 253 901 283 893 307C889 319 877 325 858 327L820 327A78 78 0 0 0 664 327L340 331A78 78 0 0 0 184 327Z';

function Wheel({ x, hot }) {
  return (
    <g transform={`translate(${x} 322)`}>
      <circle r="64" className="tyre" /><circle r="47" className="rim" />
      <circle r="30" className={hot ? 'part-shape lit' : 'part-shape'} />
      <g className="spin">{Array.from({ length: 10 }, (_, i) => <path key={i} d="M-3.5 -10L-6 -45M3.5 -10L6 -45" className="spoke" transform={`rotate(${i * 36})`} />)}</g>
      <circle r="9" className="hub" />
    </g>
  );
}

/** The round showroom platform under the car. Its marks turn with the car. */
const Platform = () => (
  <g className="platform">
    <ellipse cx="500" cy="386" rx="462" ry="40" fill="url(#floor)" />
    <ellipse cx="500" cy="386" rx="462" ry="40" className="rim-line" />
    <ellipse cx="500" cy="386" rx="446" ry="36" pathLength="720" className="marks" />
  </g>
);

/** The far side of the car, seen through the glass. It slides behind the near side, which gives depth. */
const FarSide = () => (
  <g className="far" aria-hidden="true">
    <path d={BODY} />
    {[262, 742].map((x) => <g key={x}><circle cx={x} cy="322" r="60" /><circle cx={x} cy="322" r="44" /></g>)}
  </g>
);

/** One part drawn inside the car. It lights up when it is the part in question. */
const Shape = ({ k, lit, children }) => <g className={lit === k ? 'part-shape lit' : 'part-shape'}>{children}</g>;

function Car({ lit, electric }) {
  return (
    <g>
      <path d={BODY} className="shell" />
      <g clipPath="url(#body)"><path d="M-260 60H-150L-250 400H-360Z" className="sweep" /></g>
      <g className="inside">
        {/* seats, dashboard, floor */}
        <path d="M470 286C462 262 470 252 492 254L528 256C534 236 536 206 546 184C552 172 566 176 565 190C563 224 556 262 546 286Z" />
        <path d="M640 284C632 262 640 252 660 254L694 256C700 236 704 206 714 186C720 174 734 178 732 192C730 226 722 262 712 284Z" />
        <path d="M352 186C376 196 402 200 424 202C420 220 404 236 378 242L356 292" />
        <path d="M344 306H662" />
      </g>
      {electric
        ? <Shape k="charging" lit={lit}><rect x="352" y="294" width="304" height="26" rx="7" />{Array.from({ length: 9 }, (_, i) => <path key={i} d={`M${382 + i * 30} 294V320`} />)}<path d="M656 306C684 300 676 246 742 236C790 230 816 226 838 226" /><rect x="838" y="212" width="24" height="28" rx="7" /></Shape>
        : <>
          <Shape k="engine" lit={lit}><path d="M196 262H300V304H204Z" /><path d="M208 262V250H288V262M220 304V262M240 304V262M260 304V262M280 304V262" /></Shape>
          <Shape k="exhaust" lit={lit}><path d="M300 296C330 296 330 318 356 318H470" /><rect x="470" y="308" width="62" height="20" rx="10" /><path d="M532 318H640C664 318 660 240 742 240C806 240 794 328 812 328" /><rect x="806" y="318" width="70" height="20" rx="10" /><path d="M876 328H900" /></Shape>
          <rect x="586" y="286" width="58" height="22" rx="8" className="part-shape" />
        </>}
      <Shape k="battery_12v" lit={lit}><rect x="184" y="234" width="42" height="24" rx="4" /><path d="M194 234V229M216 234V229" /></Shape>
      <Shape k="suspension" lit={lit}><path d="M262 228V240L250 246L274 254L250 262L274 270L250 278L262 284V322M742 228V240L730 246L754 254L730 262L754 270L730 278L742 284V322" /></Shape>
      <Shape k="brake_booster" lit={lit}><path d="M262 322C300 322 318 292 320 254M330 252C344 300 400 300 520 300H650C700 300 700 322 742 322" /><ellipse cx="328" cy="236" rx="12" ry="19" /><rect x="298" y="228" width="19" height="14" rx="3" /><path d="M340 236H372L380 276" /></Shape>
      <Shape k="climate" lit={lit}><path d="M352 206C366 194 382 206 396 196M352 214C366 202 382 214 396 204" /></Shape>
      <Shape k="infotainment" lit={lit}><rect x="394" y="208" width="10" height="30" rx="3" transform="rotate(14 399 223)" /></Shape>
      <Shape k="steering" lit={lit}><ellipse cx="446" cy="218" rx="7" ry="24" transform="rotate(24 446 218)" /><path d="M440 220L400 250L300 300" /></Shape>
      <Wheel x={262} hot={lit === 'brake_booster'} /><Wheel x={742} hot={lit === 'brake_booster'} />
      <path d="M376 180C416 145 456 122 506 113L560 109L556 182L378 187ZM574 108C612 106 650 107 690 111L700 180L574 182ZM704 112C754 120 792 144 818 176L714 180Z" className="glass" />
      <path d="M418 148L500 186M604 108L664 180" className="glint" />
      <Shape k="door_seal" lit={lit}><path d="M394 188C390 240 396 290 414 316H560L566 110M566 110L574 316H650C662 280 690 250 706 240L702 180" /></Shape>
      <path d="M360 200C520 190 700 188 880 204" className="crease" /><path d="M350 312C460 302 560 304 660 298" className="crease" />
      <path d="M496 212H526M656 210H686" className="handle" />
      <path d="M112 252C136 240 168 234 196 232C182 246 150 256 112 260Z" className="lamp" /><path d="M896 218C874 212 854 210 838 210C850 222 874 230 898 232Z" className="lamp tail" />
      {lit === 'paint_trim' && <path d={BODY} className="part-shape lit" />}
      <path d={BODY} className="outline" />
    </g>
  );
}

/** The dotted line from a part up to its box. It moves with the car, so it never comes loose from the part. */
function Lead({ x, w, from, className }) {
  const [px, py] = from;
  const foot = 118;
  const cx = Math.min(Math.max(px, x + 30), x + w - 30);
  return <g className={`callout ${className}`}><path className="lead" d={cx === px ? `M${px} ${py - 16}V${foot - 14}` : `M${px} ${py - 16}V${foot + 16}H${cx}V${foot - 14}`} /></g>;
}

function Callout({ x, w, className, kicker, title, lines }) {
  return (
    <g className={`callout ${className}`}>
      <rect x={x} y="8" width={w} height="110" rx="16" />
      <text x={x + 18} y="33" className="kicker">{kicker}</text>
      <text x={x + 18} y="60" className="title">{title}</text>
      {lines.map((l, i) => <text key={l} x={x + 18} y={82 + i * 20} className="line">{l}</text>)}
    </g>
  );
}

const short = (t, n) => (t.length > n ? `${t.slice(0, n - 1).trimEnd()}…` : t);

/** The car seen through: every point is a part, sized by its complaints on this model so far. */
export function CarStage({ complaints, signal, signals, asOf, onSelect, still }) {
  const model = signal?.model;
  const counts = useMemo(() => {
    const out = {};
    for (const c of complaints) if (c.reported <= asOf && (!model || c.model === model)) out[c.component] = (out[c.component] || 0) + 1;
    return out;
  }, [complaints, asOf, model]);
  const lit = signal?.component;
  const best = signal?.link.best;
  const electric = ELECTRIC.test(model || '');
  const kind = signal ? tone(signal) : '';
  const at = AT[lit];
  const repair = signal?.link.repair;
  const why = !signal ? null : best
    ? { kicker: `${best.change.key}, ${nice(best.change.effective)}`, title: short(best.change.title.replace(/^[^:]+:\s*/, '').replace(/^./, (m) => m.toUpperCase()), 34), lines: [`${best.hits} of ${best.total} cars have this change`, signal.next.length ? `Also went into ${signal.next.map((n) => n.model).join(' and ')}` : `${best.controlHits} of ${best.controlTotal} among other ${model} complaints`] }
    : signal.link.verdict === 'repair'
      ? { kicker: 'No engineering change fits', title: 'Earlier body repairs', lines: [`${repair.hits} of ${repair.total} cars were repaired before`, `${repair.controlHits} of ${repair.controlTotal} among other ${model} complaints`] }
      : { kicker: 'Not explained yet', title: 'No change fits', lines: ['Look at the complaints first'] };
  const label = signal
    ? `${model} seen from the side. ${partName(lit)} is lit: ${plural(signal.count, 'complaint')}. ${why.title}. ${why.lines.join('. ')}.`
    : `Car seen from the side with ${Object.keys(counts).length} parts that have complaints. Nothing is flagged.`;
  const left = at && at[0] < 500;
  const what = signal && { x: left ? 16 : 700, w: 284, from: [at[0] + (left ? -6 : 6), at[1] + 50], className: 'what' };
  const cause = signal && { x: left ? 314 : 312, w: 374, from: [at[0] + (left ? 6 : -6), at[1] + 50], className: 'why' };
  return (
    <svg className={`car ${kind} ${still ? 'still' : ''}`} viewBox="0 0 1000 482" role="img" aria-label={label}>
      <defs>
        <linearGradient id="shell" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#7fd6ff" stopOpacity=".26" /><stop offset=".5" stopColor="#6f74d8" stopOpacity=".14" /><stop offset="1" stopColor="#c58bff" stopOpacity=".3" /></linearGradient>
        <linearGradient id="edge" x1="0" x2="1"><stop offset="0" stopColor="#a9ecff" /><stop offset=".5" stopColor="#a4adff" /><stop offset="1" stopColor="#dcb0ff" /></linearGradient>
        <linearGradient id="glass" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#d6e6ff" stopOpacity=".3" /><stop offset="1" stopColor="#8b93e6" stopOpacity=".06" /></linearGradient>
        <radialGradient id="floor"><stop offset="0" stopColor="#8d8cff" stopOpacity=".5" /><stop offset="1" stopColor="#8d8cff" stopOpacity="0" /></radialGradient>
        <radialGradient id="heat"><stop offset="0" stopColor="var(--tone)" stopOpacity=".6" /><stop offset="1" stopColor="var(--tone)" stopOpacity="0" /></radialGradient>
        <linearGradient id="sweep" x1="0" x2="1"><stop offset="0" stopColor="#fff" stopOpacity="0" /><stop offset=".5" stopColor="#e6ecff" stopOpacity=".3" /><stop offset="1" stopColor="#fff" stopOpacity="0" /></linearGradient>
        <clipPath id="body"><path d={BODY} /></clipPath>
      </defs>
      <g transform="translate(0 50)"><Platform /></g>
      <g className="turn"><g transform="translate(0 50)">
        <FarSide />
        {[24, 15, 8].map((w) => <path key={w} d={BODY} className="halo" strokeWidth={w} />)}
        <Car lit={lit} electric={electric} />
        {at && <circle cx={at[0]} cy={at[1]} r="74" fill="url(#heat)" className="heat" />}
        {Object.keys(PARTS).filter((p) => counts[p] && p !== lit && !(electric && p === 'exhaust') && !(!electric && model && p === 'charging')).map((p) => {
          const other = signals.find((s) => s.component === p && s.model === model);
          return <g key={p} className="point" onClick={other ? () => onSelect(other.id) : undefined}><title>{`${PARTS[p]}: ${plural(counts[p], 'complaint')}`}</title><circle cx={AT[p][0]} cy={AT[p][1]} r={6 + Math.min(5, Math.sqrt(counts[p]))} /><text x={AT[p][0]} y={AT[p][1] + 4}>{counts[p]}</text></g>;
        })}
        {at && <g className="spot"><circle cx={at[0]} cy={at[1]} r="17" className="ring" /><circle cx={at[0]} cy={at[1]} r="17" /><text x={at[0]} y={at[1] + 5.5}>{signal.count}</text></g>}
      </g>
        {signal && <><Lead {...what} /><Lead {...cause} /></>}
      </g>
      {signal && <>
        <Callout {...what} kicker={`${model}, first flagged ${nice(signal.raisedOn)}`} title={partName(lit)} lines={[`${plural(signal.count, 'complaint')}, ${signal.lastWeek} in the last 7 days`, `Written in ${plural(signal.languages.length, 'language')}`]} />
        <Callout {...cause} kicker={why.kicker} title={why.title} lines={why.lines} />
      </>}
      {!signal && <text x="500" y="70" className="quietline">Each number is how many complaints that part has so far.</text>}
    </svg>
  );
}
