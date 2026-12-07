/**
 * Summations engine (CLRS 3e App. A): exact rational arithmetic, closed forms, the integral bounds, the ratio
 * (geometric-tail) bound, the splitting bound, figure geometry and an original practice generator.
 * Pure module: no DOM. Indices are whole numbers; lg means log base 2 and ln the natural logarithm.
 */

// ---------- exact rationals ----------
const big = x => BigInt(x);
const abs = a => (a < 0n ? -a : a);
const gcd = (a, b) => { a = abs(a); b = abs(b); while (b) [a, b] = [b, a % b]; return a; };
const bits = a => abs(a).toString(2).length;

/** An exact rational n/d in lowest terms with d > 0. */
export class Q {
  constructor(n, d = 1n) {
    n = big(n); d = big(d);
    if (d === 0n) throw new RangeError('zero denominator');
    if (d < 0n) { n = -n; d = -d; }
    const g = gcd(n, d) || 1n;
    this.n = n / g; this.d = d / g;
    Object.freeze(this);
  }
  static from(v) {
    if (v instanceof Q) return v;
    if (typeof v === 'bigint') return new Q(v);
    if (Number.isInteger(v)) return new Q(big(v));
    if (typeof v === 'string') return parseExact(v);
    throw new TypeError('not an exact value: ' + v);
  }
  add(o) { o = Q.from(o); return new Q(this.n * o.d + o.n * this.d, this.d * o.d); }
  sub(o) { o = Q.from(o); return new Q(this.n * o.d - o.n * this.d, this.d * o.d); }
  mul(o) { o = Q.from(o); return new Q(this.n * o.n, this.d * o.d); }
  div(o) { o = Q.from(o); if (o.n === 0n) throw new RangeError('division by zero'); return new Q(this.n * o.d, this.d * o.n); }
  neg() { return new Q(-this.n, this.d); }
  abs() { return new Q(abs(this.n), this.d); }
  pow(e) {
    if (!Number.isInteger(e)) throw new RangeError('integer exponent required');
    if (e < 0) return new Q(1n).div(this).pow(-e);
    return new Q(this.n ** big(e), this.d ** big(e));
  }
  cmp(o) { o = Q.from(o); const l = this.n * o.d, r = o.n * this.d; return l < r ? -1 : l > r ? 1 : 0; }
  eq(o) { return this.cmp(o) === 0; }
  isZero() { return this.n === 0n; }
  isInteger() { return this.d === 1n; }
  /** Nearest double, also when numerator and denominator are too large for a double on their own. */
  toNumber() {
    const shift = Math.max(0, Math.max(bits(this.n), bits(this.d)) - 1000);
    const s = big(shift);
    return Number(this.n >> s) / Number(this.d >> s);
  }
  toString() { return this.d === 1n ? String(this.n) : this.n + '/' + this.d; }
}
export const q = (n, d = 1) => new Q(big(n), big(d));
const ZERO = q(0), ONE = q(1);

/** Parses "12", "-7/4" or "0.375" as an exact rational; throws on anything else. */
export function parseExact(text) {
  const r = parseAnswer(text);
  if (!r) throw new RangeError('not a number: ' + text);
  return r.value;
}

/** Reads a typed answer: a whole number, a fraction a/b or a decimal. Returns {value, decimals} or null. */
export function parseAnswer(text) {
  const s = String(text ?? '').trim().replace(/[−–]/g, '-').replace(/\s+/g, '');
  let m;
  if (/^[+-]?\d+$/.test(s)) return { value: new Q(big(s)), decimals: null };
  if ((m = s.match(/^([+-]?\d+)\/([+-]?\d+)$/))) { if (big(m[2]) === 0n) return null; return { value: new Q(big(m[1]), big(m[2])), decimals: null }; }
  if ((m = s.match(/^([+-]?)(\d*)\.(\d+)$/))) {
    const v = new Q(big((m[2] || '0') + m[3]), 10n ** big(m[3].length));
    return { value: m[1] === '-' ? v.neg() : v, decimals: m[3].length };
  }
  return null;
}

const whole = (x, name, lo = -Infinity, hi = Infinity) => {
  if (!Number.isInteger(x) || x < lo || x > hi) throw new RangeError(`${name} must be a whole number from ${lo} to ${hi}`);
  return x;
};

// ---------- closed forms (CLRS 3e App. A.1) ----------
/** Exact Σ_{k=m}^{n} term(k), with term returning a Q (or an integer); an empty range gives 0. */
export function sumRange(m, n, term) {
  let s = ZERO;
  for (let k = m; k <= n; k++) s = s.add(term(k));
  return s;
}
const S1 = n => big(n) * big(n + 1) / 2n;
const S2 = n => big(n) * big(n + 1) * big(2 * n + 1) / 6n;
const S3 = n => S1(n) * S1(n);
/** Σ_{k=m}^{n} k = n(n+1)/2 − (m−1)m/2. */
export const arithmeticSum = (m, n) => (n < m ? ZERO : new Q(S1(n) - S1(m - 1)));
/** Σ_{k=m}^{n} k² from n(n+1)(2n+1)/6. */
export const squareSum = (m, n) => (n < m ? ZERO : new Q(S2(n) - S2(m - 1)));
/** Σ_{k=m}^{n} k³ from (n(n+1)/2)². */
export const cubeSum = (m, n) => (n < m ? ZERO : new Q(S3(n) - S3(m - 1)));
/** Σ_{k=0}^{n} x^k = (x^{n+1} − 1)/(x − 1) for x ≠ 1, and n + 1 for x = 1. */
export function geometricSum(x, n) {
  x = Q.from(x); whole(n, 'n', 0);
  return x.eq(ONE) ? q(n + 1) : x.pow(n + 1).sub(ONE).div(x.sub(ONE));
}
const inUnit = x => x.cmp(-1) > 0 && x.cmp(1) < 0;
/** Σ_{k=0}^{∞} x^k = 1/(1 − x), only for |x| < 1. */
export function geometricSeries(x) {
  x = Q.from(x);
  if (!inUnit(x)) throw new RangeError('the infinite geometric series converges only for |x| < 1');
  return ONE.div(ONE.sub(x));
}
/** Σ_{k=0}^{n} k x^k = (x − (n+1)x^{n+1} + n x^{n+2})/(1 − x)² for x ≠ 1; n(n+1)/2 for x = 1. */
export function kxSum(x, n) {
  x = Q.from(x); whole(n, 'n', 0);
  if (x.eq(ONE)) return arithmeticSum(1, n);
  return x.sub(x.pow(n + 1).mul(n + 1)).add(x.pow(n + 2).mul(n)).div(ONE.sub(x).pow(2));
}
/** Σ_{k=0}^{∞} k x^k = x/(1 − x)², only for |x| < 1 (the geometric series differentiated, times x). */
export function kxSeries(x) {
  x = Q.from(x);
  if (!inUnit(x)) throw new RangeError('Σ k x^k converges only for |x| < 1');
  return x.div(ONE.sub(x).pow(2));
}
/** H_n = Σ_{k=1}^{n} 1/k, exactly. */
export const harmonic = n => sumRange(1, whole(n, 'n', 0), k => q(1, k));
/** Σ_{k≥1} k^p x^k for p = 0…3 and 0 < x < 1, in closed form. */
export function powerGeometricSeries(p, x) {
  x = Q.from(x);
  if (!(x.cmp(0) > 0 && x.cmp(1) < 0)) throw new RangeError('x must lie strictly between 0 and 1');
  const u = ONE.sub(x);
  switch (p) {
    case 0: return x.div(u);
    case 1: return x.div(u.pow(2));
    case 2: return x.mul(ONE.add(x)).div(u.pow(3));
    case 3: return x.mul(ONE.add(x.mul(4)).add(x.pow(2))).div(u.pow(4));
    default: throw new RangeError('p must be 0, 1, 2 or 3');
  }
}

// ---------- number display ----------
/** Display rule shared by the page: whole values as integers, others to 6 significant digits; ∞ for infinity. */
export function fmt(v) {
  if (v instanceof Q) v = v.toNumber();
  if (v === Infinity) return '∞';
  if (v === -Infinity) return '−∞';
  const s = Number.isInteger(v) && Math.abs(v) < 1e15 ? String(v) : String(Number(v.toPrecision(6)));
  return s.replace(/^-/, '−');
}

// ---------- integral approximation (CLRS 3e App. A.2) ----------
export const MAX_N = 60;
/** Summands for the integral picture: f, an antiderivative F, monotonicity on x ≥ 0, and exact terms where rational. */
export const CURVES = {
  recip: { label: '1/k', increasing: false, f: x => 1 / x, F: x => Math.log(x), exact: k => q(1, k) },
  square: { label: 'k²', increasing: true, f: x => x * x, F: x => x ** 3 / 3, exact: k => q(k * k) },
  ln: { label: 'ln k', increasing: true, f: x => Math.log(x), F: x => (x === 0 ? 0 : x * Math.log(x) - x) },
  sqrt: { label: '√k', increasing: true, f: x => Math.sqrt(x), F: x => 2 * x ** 1.5 / 3 },
  halfpow: { label: '2^−k', increasing: false, f: x => 2 ** -x, F: x => -(2 ** -x) / Math.LN2, exact: k => new Q(1n, 2n ** big(k)) },
};

/**
 * Σ_{k=m}^{n} f(k) and its integral bounds. For increasing f: ∫_{m−1}^{n} f ≤ Σ ≤ ∫_{m}^{n+1} f; for decreasing f:
 * ∫_{m}^{n+1} f ≤ Σ ≤ ∫_{m−1}^{n} f. When a bound's integral diverges (1/x near 0) it is ∞, and `peeled` gives
 * f(m) + ∫_{m}^{n} f, the bound obtained by taking the first term out.
 */
export function integralBounds(id, m, n) {
  const c = CURVES[id];
  if (!c) throw new RangeError('unknown summand ' + id);
  whole(m, 'm', 1, MAX_N); whole(n, 'n', 1, MAX_N);
  if (m > n) throw new RangeError('the first index m must not exceed the last index n');
  const sumExact = c.exact ? sumRange(m, n, c.exact) : null;
  let sum = 0;
  if (sumExact) sum = sumExact.toNumber(); else for (let k = m; k <= n; k++) sum += c.f(k);
  const I = (a, b) => c.F(b) - c.F(a);
  const lower = c.increasing ? I(m - 1, n) : I(m, n + 1);
  const upper = c.increasing ? I(m, n + 1) : I(m - 1, n);
  const peeled = Number.isFinite(upper) ? null : c.f(m) + I(m, n);
  const tol = 1e-9 * Math.max(1, Math.abs(sum));
  return { id, label: c.label, m, n, increasing: c.increasing, sum, sumExact, lower, upper, peeled,
    holds: lower <= sum + tol && sum <= (peeled ?? upper) + tol };
}

/**
 * Geometry of the integral picture in a W × H box. Bars of height f(k) sit over [k−1, k] ('left') or [k, k+1]
 * ('right'); the shaded area is the integral they are compared with. For increasing f, left bars lie above the
 * curve (Σ ≥ ∫_{m−1}^{n} f, the lower bound) and right bars below it (the upper bound); for decreasing f it is the
 * reverse.
 */
export function integralFigure(id, m, n, placement = 'left', W = 640, H = 300) {
  const r = integralBounds(id, m, n), c = CURVES[id];
  if (placement !== 'left' && placement !== 'right') throw new RangeError('placement must be left or right');
  const pad = { l: 46, r: 12, t: 14, b: 30 }, x0 = m - 1, x1 = n + 1;
  const sample = [];
  for (let i = 0; i <= 240; i++) { const x = x0 + (x1 - x0) * i / 240, y = c.f(x); if (Number.isFinite(y)) sample.push([x, y]); }
  const top = c.increasing ? c.f(n + 1) * 1.06 : c.f(m) * 1.3;
  const bottom = Math.min(0, ...sample.filter(([x]) => x >= 0.35).map(([, y]) => y));
  const sx = x => pad.l + (x - x0) / (x1 - x0) * (W - pad.l - pad.r);
  const sy = y => H - pad.b - (y - bottom) / (top - bottom) * (H - pad.t - pad.b);
  const clampY = y => Math.max(bottom - (top - bottom) * 0.1, Math.min(top * 1.2, y));
  const bars = [];
  for (let k = m; k <= n; k++) {
    const a = placement === 'left' ? k - 1 : k, y = c.f(k);
    bars.push({ k, x: sx(a), w: sx(a + 1) - sx(a), y: sy(Math.max(y, 0)), h: Math.abs(sy(y) - sy(0)), negative: y < 0 });
  }
  const pt = ([x, y]) => sx(x).toFixed(2) + ' ' + sy(clampY(y)).toFixed(2);
  const curve = 'M' + sample.map(pt).join(' L');
  const [ia, ib] = placement === 'left' ? [m - 1, n] : [m, n + 1];
  const inside = sample.filter(([x]) => x >= ia - 1e-9 && x <= ib + 1e-9);
  const area = inside.length ? 'M' + sx(inside[0][0]).toFixed(2) + ' ' + sy(0).toFixed(2) + ' L' + inside.map(pt).join(' L') + ' L' + sx(inside.at(-1)[0]).toFixed(2) + ' ' + sy(0).toFixed(2) + ' Z' : '';
  const barsAbove = (placement === 'left') === c.increasing, peak = c.increasing ? c.f(n + 1) : c.f(m);
  const step = Math.max(1, Math.ceil((x1 - x0) / 12));
  const xTicks = [];
  for (let x = x0; x <= x1; x += step) xTicks.push({ x: sx(x), label: String(x) });
  return { ...r, W, H, placement, bars, curve, area, interval: [ia, ib], barsAbove, shows: barsAbove ? 'lower' : 'upper',
    axis: { x0: sx(x0), x1: sx(x1), y0: sy(0), top: sy(top), bottom: sy(bottom), left: pad.l },
    xTicks, yTicks: [{ y: sy(0), label: '0' }, { y: sy(peak), label: fmt(peak) }] };
}

// ---------- the ratio bound and geometric tails ----------
export const RATIO_CHOICES = ['1/2', '1/3', '2/5', '2/3', '3/4', '4/5', '9/10'];
export const MAX_START = 40;
/**
 * a_k = k^p x^k for k ≥ 1. Because a_{k+1}/a_k = ((k+1)/k)^p x never increases with k, r = a_{k0+1}/a_{k0} bounds
 * every later ratio, so for r < 1: Σ_{k≥k0} a_k ≤ a_{k0}(1 + r + r² + …) = a_{k0}/(1 − r).
 */
export function ratioTail(p, x, k0, show = 24) {
  whole(p, 'p', 0, 3); whole(k0, 'k0', 1, MAX_START);
  x = Q.from(x);
  if (!(x.cmp(0) > 0 && x.cmp(1) < 0)) throw new RangeError('x must lie strictly between 0 and 1');
  const a = k => q(k).pow(p).mul(x.pow(k));
  const r = a(k0 + 1).div(a(k0)), ok = r.cmp(1) < 0;
  const head = sumRange(1, k0 - 1, a), exact = powerGeometricSeries(p, x);
  const tailBound = ok ? a(k0).div(ONE.sub(r)) : null, bound = ok ? head.add(tailBound) : null;
  let firstStart = 1;
  while (a(firstStart + 1).div(a(firstStart)).cmp(1) >= 0) firstStart++;
  const K = Math.min(48, Math.max(show, k0 + 8));
  const terms = Array.from({ length: K }, (_, i) => {
    const k = i + 1;
    return { k, value: a(k).toNumber(), envelope: ok && k >= k0 ? a(k0).mul(r.pow(k - k0)).toNumber() : null };
  });
  return { p, x, k0, r, ok, ak0: a(k0), head, tailBound, bound, exact, tailExact: exact.sub(head), firstStart, terms };
}

/** Bars for the tail picture: a_k for k = 1…K, head bars before k0, and the geometric envelope a_{k0} r^{k−k0}. */
export function tailFigure(res, W = 640, H = 260) {
  const pad = { l: 46, r: 12, t: 14, b: 30 }, K = res.terms.length;
  const top = Math.max(...res.terms.map(t => Math.max(t.value, t.envelope ?? 0))) * 1.08 || 1;
  const bw = (W - pad.l - pad.r) / K;
  const sx = k => pad.l + (k - 1) * bw, sy = y => H - pad.b - y / top * (H - pad.t - pad.b);
  const bars = res.terms.map(t => ({ k: t.k, x: sx(t.k) + bw * 0.12, w: bw * 0.76, y: sy(t.value), h: sy(0) - sy(t.value), head: t.k < res.k0 }));
  const env = res.terms.filter(t => t.envelope !== null);
  const envelope = env.length ? 'M' + env.map(t => (sx(t.k) + bw / 2).toFixed(2) + ' ' + sy(t.envelope).toFixed(2)).join(' L') : '';
  const step = Math.max(1, Math.ceil(K / 12)), xTicks = [];
  for (let k = 1; k <= K; k += step) xTicks.push({ x: sx(k) + bw / 2, label: String(k) });
  return { W, H, bars, envelope, xTicks, axis: { x0: pad.l, x1: W - pad.r, y0: sy(0), top: sy(top) }, k0x: sx(res.k0), yTop: fmt(top / 1.08) };
}

// ---------- splitting a sum ----------
/** Nondecreasing, nonnegative summands for k ≥ 1, for the splitting demonstration. */
export const SPLIT_FUNCTIONS = {
  linear: { label: 'k', f: k => k },
  square: { label: 'k²', f: k => k * k },
  cube: { label: 'k³', f: k => k ** 3 },
  sqrt: { label: '√k', f: k => Math.sqrt(k) },
  lg: { label: 'lg k', f: k => Math.log2(k) },
};
/**
 * Splitting at s keeps the terms k = s+1 … n, each at least f(s+1), so Σ_{k=1}^{n} f(k) ≥ (n − s) f(s+1); the
 * largest term gives Σ ≤ n f(n). `best` is the split with the largest lower bound.
 */
export function splitBound(id, n, s) {
  const c = SPLIT_FUNCTIONS[id];
  if (!c) throw new RangeError('unknown summand ' + id);
  whole(n, 'n', 2, MAX_N); whole(s, 's', 0, n - 1);
  const values = Array.from({ length: n }, (_, i) => c.f(i + 1));
  const sum = values.reduce((a, b) => a + b, 0);
  const L = t => (n - t) * c.f(t + 1);
  let best = { s: 0, lower: L(0) };
  for (let t = 1; t < n; t++) if (L(t) > best.lower) best = { s: t, lower: L(t) };
  return { id, label: c.label, n, s, kept: n - s, threshold: c.f(s + 1), sum, lower: L(s), upper: n * c.f(n), best, values };
}

/** Bars f(1…n); kept bars (k > s) highlighted; the lower-bound box (n − s) × f(s+1) and the upper-bound box n × f(n). */
export function splitFigure(res, W = 640, H = 260) {
  const pad = { l: 46, r: 12, t: 14, b: 30 }, n = res.n;
  const top = res.values[n - 1] * 1.08 || 1, bw = (W - pad.l - pad.r) / n;
  const sx = k => pad.l + (k - 1) * bw, sy = y => H - pad.b - y / top * (H - pad.t - pad.b);
  const bars = res.values.map((v, i) => ({ k: i + 1, x: sx(i + 1) + bw * 0.1, w: bw * 0.8, y: sy(v), h: sy(0) - sy(v), kept: i + 1 > res.s }));
  const lowerBox = { x: sx(res.s + 1), y: sy(res.threshold), w: bw * res.kept, h: sy(0) - sy(res.threshold) };
  const upperLine = sy(res.values[n - 1]);
  const step = Math.max(1, Math.ceil(n / 12)), xTicks = [];
  for (let k = 1; k <= n; k += step) xTicks.push({ x: sx(k) + bw / 2, label: String(k) });
  return { W, H, bars, lowerBox, upperLine, xTicks, axis: { x0: pad.l, x1: W - pad.r, y0: sy(0) }, yTop: fmt(res.values[n - 1]) };
}

// ---------- practice generator ----------
/** Small seeded generator (mulberry32) so that a problem number always gives the same problem. */
export function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6D2B79F5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const pick = (R, a) => a[Math.floor(R() * a.length)];
const between = (R, lo, hi) => lo + Math.floor(R() * (hi - lo + 1));
const signed = d => (d < 0 ? ' − ' + -d : ' + ' + d);
const pw = (x, e) => (x.isInteger() && x.n >= 0n ? x + '^' + e : '(' + x + ')^' + e);

const MAKERS = {
  closed: [
    R => {
      const a = between(R, 2, 9), b = a + between(R, 6, 30), c = between(R, 2, 7), d = pick(R, [-5, -4, -3, -2, -1, 1, 2, 3, 4, 5, 6, 7, 8, 9]);
      const S = arithmeticSum(a, b), count = b - a + 1, answer = S.mul(c).add(d * count);
      return { prompt: `Evaluate Σ_{k=${a}}^{${b}} (${c}k${signed(d)}).`, answer,
        steps: [`Linearity: ${c}·Σ k${signed(d)}·(number of terms).`, `There are ${b} − ${a} + 1 = ${count} terms.`,
          `Σ_{k=${a}}^{${b}} k = ${b}·${b + 1}/2 − ${a - 1}·${a}/2 = ${S}.`, `${c}·${S}${signed(d)}·${count} = ${answer}.`] };
    },
    R => {
      const a = between(R, 2, 7), b = between(R, 13, 40), S = squareSum(a, b);
      return { prompt: `Evaluate Σ_{k=${a}}^{${b}} k².`, answer: S,
        steps: [`Use Σ_{k=1}^{n} k² = n(n+1)(2n+1)/6 and subtract the terms below k = ${a}.`,
          `Σ_{k=1}^{${b}} k² = ${squareSum(1, b)} and Σ_{k=1}^{${a - 1}} k² = ${squareSum(1, a - 1)}.`, `Difference: ${S}.`] };
    },
  ],
  geometric: [
    R => {
      const x = parseExact(pick(R, ['3', '1/2', '2/3', '-1/2', '1/4', '5', '3/2'])), c = between(R, 1, 6), n = between(R, 4, 8);
      const answer = geometricSum(x, n).mul(c);
      return { prompt: `Evaluate Σ_{k=0}^{${n}} ${c}·${pw(x, 'k')}.`, answer,
        steps: [`Σ_{k=0}^{n} x^k = (x^{n+1} − 1)/(x − 1) with x = ${x}, n = ${n}.`, `(${pw(x, n + 1)} − 1)/(${x} − 1) = ${geometricSum(x, n)}.`, `Times ${c}: ${answer}.`] };
    },
    R => {
      const x = parseExact(pick(R, ['1/4', '2/5', '3/5', '2/7', '5/6', '3/8'])), j = between(R, 0, 2), c = between(R, 1, 5);
      const answer = x.pow(j).mul(c).div(ONE.sub(x));
      return { prompt: `Evaluate Σ_{k=${j}}^{∞} ${c}·${pw(x, 'k')}.`, answer,
        steps: [`|x| = ${x} < 1, so the series converges.`, `Factor out the first term ${c}·${pw(x, j)}: the sum is ${c}·${pw(x, j)}/(1 − ${x}).`, `The sum is ${answer}.`] };
    },
    R => {
      const x = parseExact(pick(R, ['1/4', '2/7', '3/5', '1/6', '3/8', '2/5'])), answer = kxSeries(x);
      return { prompt: `Evaluate Σ_{k=1}^{∞} k·${pw(x, 'k')}.`, answer,
        steps: [`Differentiate Σ x^k = 1/(1 − x) and multiply by x: Σ k x^k = x/(1 − x)² for |x| < 1.`, `With x = ${x}: ${x}/(1 − ${x})² = ${answer}.`] };
    },
  ],
  telescoping: [
    R => {
      const a = between(R, 2, 9), b = a + between(R, 5, 40), answer = q(1, a).sub(q(1, b + 1));
      return { prompt: `Evaluate Σ_{k=${a}}^{${b}} 1/(k(k+1)).`, answer,
        steps: [`1/(k(k+1)) = 1/k − 1/(k+1), so the sum telescopes.`, `Only 1/${a} and −1/${b + 1} survive: ${answer}.`] };
    },
    R => {
      const a = between(R, 1, 8), b = a + between(R, 5, 30), answer = q(1, a).add(q(1, a + 1)).sub(q(1, b + 1)).sub(q(1, b + 2));
      return { prompt: `Evaluate Σ_{k=${a}}^{${b}} 2/(k(k+2)).`, answer,
        steps: [`2/(k(k+2)) = 1/k − 1/(k+2): each term cancels the one two places later.`, `Survivors: 1/${a} + 1/${a + 1} − 1/${b + 1} − 1/${b + 2} = ${answer}.`] };
    },
  ],
  integral: [
    R => {
      const m = between(R, 2, 6), n = m + between(R, 6, 20), lower = pick(R, [true, false]);
      const answer = lower ? q(n ** 4 - (m - 1) ** 4, 4) : q((n + 1) ** 4 - m ** 4, 4);
      return { prompt: `x³ is increasing for x ≥ 0. Give the integral ${lower ? 'lower' : 'upper'} bound for Σ_{k=${m}}^{${n}} k³, that is ${lower ? `∫_{${m - 1}}^{${n}}` : `∫_{${m}}^{${n + 1}}`} x³ dx.`, answer,
        steps: [`An antiderivative of x³ is x⁴/4.`, lower ? `(${n}⁴ − ${m - 1}⁴)/4 = ${answer}.` : `(${n + 1}⁴ − ${m}⁴)/4 = ${answer}.`,
          `Check: the exact sum is ${cubeSum(m, n)}, which lies between the two bounds.`] };
    },
    R => {
      const m = between(R, 2, 8), n = m + between(R, 5, 40), lower = pick(R, [true, false]);
      const answer = lower ? q(1, m).sub(q(1, n + 1)) : q(1, m - 1).sub(q(1, n));
      return { prompt: `1/x² is decreasing for x > 0. Give the integral ${lower ? 'lower' : 'upper'} bound for Σ_{k=${m}}^{${n}} 1/k², that is ${lower ? `∫_{${m}}^{${n + 1}}` : `∫_{${m - 1}}^{${n}}`} dx/x².`, answer,
        steps: [`An antiderivative of 1/x² is −1/x.`, lower ? `1/${m} − 1/${n + 1} = ${answer}.` : `1/${m - 1} − 1/${n} = ${answer}.`,
          `For decreasing f the interval moves right for the lower bound and left for the upper bound.`] };
    },
  ],
};
export const PRACTICE_KINDS = { mixed: 'Mixed', closed: 'Arithmetic and power sums', geometric: 'Geometric sums', telescoping: 'Telescoping sums', integral: 'Integral bounds' };
const SALT = { mixed: 0, closed: 101, geometric: 202, telescoping: 303, integral: 404 };
export const PRACTICE_SEED = 2357;

/** Problem number `index` (0, 1, 2, …) of the given kind; the same arguments always give the same problem. */
export function makeProblem(kind = 'mixed', index = 0, seed = PRACTICE_SEED) {
  if (!(kind in SALT)) throw new RangeError('unknown practice kind ' + kind);
  whole(index, 'index', 0);
  const R = rng(seed * 7919 + index * 104729 + SALT[kind]);
  const family = kind === 'mixed' ? pick(R, Object.keys(MAKERS)) : kind;
  const made = pick(R, MAKERS[family])(R), minus = t => t.replace(/-(?=\d)/g, '−');
  return { kind: family, index, prompt: minus(made.prompt), answer: made.answer, steps: made.steps.map(minus) };
}

/** Grades a typed answer exactly; a decimal also passes when it is the answer rounded to the digits typed (4+ significant). */
export function checkAnswer(problem, text) {
  const p = parseAnswer(text), ans = problem.answer;
  const exact = (ans.isInteger() ? ans.toString() : `${ans} ≈ ${fmt(ans)}`).replace(/-(?=\d)/g, '−');
  if (!p) return { status: 'invalid', message: 'Enter a whole number, a fraction such as 7/12, or a decimal.' };
  if (p.value.eq(ans)) return { status: 'correct', message: `Correct: ${exact}.` };
  if (p.decimals !== null) {
    const err = p.value.sub(ans).abs();
    if (err.cmp(new Q(1n, 2n * 10n ** big(p.decimals))) <= 0 && err.mul(10000).cmp(ans.abs()) <= 0)
      return { status: 'correct', message: `Correct to the digits given; the exact value is ${exact}.` };
  }
  return { status: 'incorrect', message: 'Not yet. Check the first and last index and the number of terms, or show the solution.' };
}
