import { poissonTail, dayOf, isoOf } from './stats.js';

/**
 * Settings were chosen on simulated companies 1-100 and then checked on
 * companies 101-300, which were never used for choosing. The steady-count backup was
 * added later, after the real recall test showed slow problems being missed, and was
 * then checked on companies 301-500. See scripts/backtest.js.
 */
export const DEFAULTS = {
  windowDays: 14, // how far back "recent" reaches
  baselineDays: 90, // the quiet period we compare against
  minCount: 6, // never raise a signal on fewer complaints than this
  maxP: 0.002, // how surprising the rise must be
  steadyCount: 10, // backup: raise at month end on this many in the month, however slow the rise
  priorCount: 1, // stops a component with no history looking infinitely surprising
};

/** Complaints about the same part of the same model belong together. */
export const groupKey = (c) => `${c.model}|${c.component}`;

/** Is this group unusually busy on `today`? Uses only complaints up to that day. */
export function assessGroup(complaints, today, options = {}) {
  const o = { ...DEFAULTS, ...options };
  const recentFrom = today - o.windowDays + 1;
  const baseFrom = recentFrom - o.baselineDays;
  const recent = [];
  let baseline = 0;
  for (const c of complaints) {
    const d = dayOf(c.reported);
    if (d > today || d < baseFrom) continue;
    if (d >= recentFrom) recent.push(c);
    else baseline += 1;
  }
  const expected = ((baseline + o.priorCount) / o.baselineDays) * o.windowDays;
  const p = poissonTail(recent.length, expected);
  const sudden = recent.length >= o.minCount && p <= o.maxP;
  if (!sudden && isoOf(today + 1).endsWith('-01')) {
    const month = isoOf(today).slice(0, 7);
    const list = complaints.filter((c) => c.reported.startsWith(month));
    if (list.length >= o.steadyCount) return { recent: list, count: list.length, baseline, expected, p, trigger: 'steady', raised: true };
  }
  return { recent, count: recent.length, baseline, expected, p, trigger: 'sudden', raised: sudden };
}

/** Every group that is unusually busy on `today`, most surprising first. */
export function detect(complaints, todayIso, options = {}) {
  const today = dayOf(todayIso);
  const groups = new Map();
  for (const c of complaints) {
    if (!c.component || c.component === 'other') continue;
    const key = groupKey(c);
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(c);
  }
  const signals = [];
  for (const [key, list] of groups) {
    const a = assessGroup(list, today, options);
    if (!a.raised) continue;
    const [model, component] = key.split('|');
    signals.push({
      id: key,
      model,
      component,
      count: a.count,
      expected: a.expected,
      p: a.p,
      trigger: a.trigger,
      complaints: a.recent,
      languages: [...new Set(a.recent.map((c) => c.language))].sort(),
      firstReported: a.recent.map((c) => c.reported).sort()[0],
      asOf: todayIso,
    });
  }
  return signals.sort((x, y) => x.p - y.p);
}

/** Walk forward one day at a time and note the first day each group was raised. */
export function replay(complaints, fromIso, toIso, options = {}) {
  const firstRaised = new Map();
  for (let d = dayOf(fromIso); d <= dayOf(toIso); d++) {
    for (const s of detect(complaints, isoOf(d), options)) {
      if (!firstRaised.has(s.id)) firstRaised.set(s.id, s);
    }
  }
  return firstRaised;
}

/**
 * The comparison: a fixed-count review. At each month end the team opens a case
 * for any part with at least `threshold` complaints that month.
 */
export function monthlyReview(complaints, fromIso, toIso, threshold = 10) {
  const opened = new Map();
  const counts = new Map();
  for (let d = dayOf(fromIso); d <= dayOf(toIso); d++) {
    const iso = isoOf(d);
    for (const c of complaints) {
      if (c.reported.slice(0, 10) === iso) counts.set(groupKey(c), (counts.get(groupKey(c)) || 0) + 1);
    }
    if (isoOf(d + 1).slice(8) === '01') {
      for (const [k, n] of counts) if (n >= threshold && !opened.has(k)) opened.set(k, iso);
      counts.clear();
    }
  }
  return opened;
}
