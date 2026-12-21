// Small, dependency-free statistics. Every number Tracer shows comes from here,
// never from the language model.

/** P(X >= k) for a Poisson variable with the given mean. */
export function poissonTail(k, mean) {
  if (k <= 0) return 1;
  if (mean <= 0) return 0;
  let term = Math.exp(-mean);
  let below = term;
  for (let i = 1; i < k; i++) {
    term *= mean / i;
    below += term;
  }
  return Math.max(0, 1 - below);
}

/** P(X >= k) for a Binomial(n, p) variable. */
export function binomialTail(k, n, p) {
  if (k <= 0) return 1;
  if (k > n || p <= 0) return 0;
  if (p >= 1) return 1;
  let logTerm = n * Math.log(1 - p);
  let tail = 0;
  for (let i = 0; i <= n; i++) {
    if (i > 0) logTerm += Math.log((n - i + 1) / i) + Math.log(p / (1 - p));
    if (i >= k) tail += Math.exp(logTerm);
  }
  return Math.min(1, tail);
}

const DAY = 86400000;
/** Whole days since 1970 for a YYYY-MM-DD string. */
export const dayOf = (iso) => Math.floor(Date.parse(`${iso.slice(0, 10)}T00:00:00Z`) / DAY);
export const isoOf = (day) => new Date(day * DAY).toISOString().slice(0, 10);
