import { PARTS } from './parts.js';

/** Turn one model answer into safe values. Anything unexpected becomes "other". */
export function cleanReadings(raw, complaints) {
  const byNumber = new Map((Array.isArray(raw) ? raw : []).map((r) => [Number(r?.n), r]));
  return complaints.map((c, i) => {
    const r = byNumber.get(i + 1);
    return {
      ...c,
      read: Boolean(r),
      component: r && r.part in PARTS ? r.part : 'other',
      language: /^[a-z]{2}$/.test(r?.language || '') ? r.language : '??',
      priorRepair: r?.earlier_body_repair === true,
      gist: typeof r?.gist === 'string' ? r.gist.slice(0, 120) : '',
    };
  });
}
