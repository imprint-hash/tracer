import { binomialTail, dayOf } from './stats.js';

/** Was this car exposed to the change: built after it, or running its software? */
export function exposed(complaint, change) {
  if (change.kind === 'software') return compareVersions(complaint.software, change.version) >= 0;
  return dayOf(complaint.built) >= dayOf(change.effective);
}

export function compareVersions(a = '0', b = '0') {
  const x = String(a).split('.').map(Number);
  const y = String(b).split('.').map(Number);
  for (let i = 0; i < Math.max(x.length, y.length); i++) {
    const diff = (x[i] || 0) - (y[i] || 0);
    if (diff) return Math.sign(diff);
  }
  return 0;
}

/** Share of `list` matching `test`, compared with the control cars. */
function compare(list, controls, test) {
  const hits = list.filter(test).length;
  const controlHits = controls.filter(test).length;
  // Add-one smoothing: a small control group must never claim 0% or 100%.
  const controlShare = (controlHits + 1) / (controls.length + 2);
  return {
    hits,
    total: list.length,
    share: list.length ? hits / list.length : 0,
    controlHits,
    controlTotal: controls.length,
    controlShare,
    p: binomialTail(hits, list.length, controlShare),
  };
}

/**
 * Compare the cars in a signal with cars of the same model that were reported
 * for something else in the same period. A change is only worth showing if the
 * complaining cars were exposed to it far more often than those control cars.
 */
export function linkSignal(signal, allComplaints, changes) {
  const from = dayOf(signal.firstReported) - 30;
  const to = dayOf(signal.asOf);
  const controls = allComplaints.filter((c) => {
    const d = dayOf(c.reported);
    return c.model === signal.model && c.component !== signal.component && d >= from && d <= to;
  });

  const candidates = changes
    .filter((ch) => ch.models.includes(signal.model) && dayOf(ch.effective) <= to)
    .map((change) => {
      const stats = compare(signal.complaints, controls, (c) => exposed(c, change));
      const sameComponent = change.component === signal.component;
      let strength = 'none';
      if (sameComponent && stats.share >= 0.8 && stats.p < 0.001) strength = 'strong';
      else if (sameComponent && stats.share >= 0.6 && stats.p < 0.05) strength = 'possible';
      return { change, sameComponent, strength, ...stats };
    })
    .sort((a, b) => rank(b) - rank(a) || a.p - b.p);

  const repair = compare(signal.complaints, controls, (c) => Boolean(c.priorRepair));
  const repairExplains = repair.share >= 0.6 && repair.p < 0.001;
  const best = candidates.find((c) => c.strength !== 'none') || null;

  let verdict = 'unexplained';
  if (best) verdict = 'change';
  else if (repairExplains) verdict = 'repair';

  return {
    verdict,
    best,
    repair: { ...repair, explains: repairExplains },
    ruledOut: candidates.filter((c) => c !== best).slice(0, 3),
    evidence: evidence(best, repair, repairExplains, signal, controls.length),
  };
}

const rank = (c) => ({ strong: 2, possible: 1, none: 0 })[c.strength];
const pct = (x) => `${Math.round(x * 100)}%`;

/** Plain sentences, for and against. Written by code so the figures are exact. */
function evidence(best, repair, repairExplains, signal, controlTotal) {
  const forIt = [];
  const against = [];
  if (best) {
    const what = best.change.kind === 'software'
      ? `run software ${best.change.version} or later`
      : `were built on or after ${best.change.effective}`;
    forIt.push(`${best.hits} of ${best.total} cars ${what}. Among other ${signal.model} complaints it is ${best.controlHits} of ${best.controlTotal}.`);
    forIt.push(`${best.change.key} changed the same part.`);
    if (best.total - best.hits > 0) against.push(`${best.total - best.hits} of ${best.total} cars were not exposed to ${best.change.key}.`);
  } else {
    against.push('No engineering change to this part lines up with these cars.');
  }
  if (repairExplains) {
    forIt.push(`${repair.hits} of ${repair.total} cars had an earlier body repair. Among other ${signal.model} complaints it is ${repair.controlHits} of ${repair.controlTotal}.`);
  }
  if (signal.count < 8) against.push(`Only ${signal.count} complaints so far.`);
  if (controlTotal < 15) against.push(`Only ${controlTotal} comparison cars, so shares are rough.`);
  against.push('Timing and overlap cannot prove the cause. Parts need to be inspected.');
  return { for: forIt, against };
}
