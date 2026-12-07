// Per-figure checks, part A. Expected values come from the independent oracles below, not from site code.
// Only the pages' *input data* (example graphs, keys, formulas) is restated here; every expected output is
// recomputed by the small oracles in this file.

const norm = s => String(s).replace(/\s+/g, ' ').trim();

// ---------- Floyd–Warshall (CLRS 25.2), own implementation ----------
/** Runs Floyd–Warshall on W (Infinity = no edge); returns final distances and #strict improvements per round. */
function fwOracle(W) {
  const n = W.length, d = W.map(r => [...r]), improved = [];
  for (let k = 0; k < n; k++) {
    let c = 0;
    const prev = d.map(r => [...r]);
    for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
      const via = prev[i][k] + prev[k][j];
      if (via < prev[i][j]) { d[i][j] = via; c++; }
    }
    improved.push(c);
  }
  return { dist: d, improved };
}
/** Brute force over all simple paths: returns {cost, path} (0-based) of the cheapest u->v path. */
function bestSimplePath(W, u, v) {
  let best = { cost: Infinity, path: null };
  const go = (x, cost, path) => {
    if (x === v) { if (cost < best.cost) best = { cost, path: [...path] }; return; }
    for (let y = 0; y < W.length; y++) if (!path.includes(y) && Number.isFinite(W[x][y]) && x !== y) go(y, cost + W[x][y], [...path, y]);
  };
  go(u, 0, [u]);
  return best;
}
// Input data: the page's "negative" example (vertices 1..4).
const FW_NEG = [[0, 3, 10, 15], [Infinity, 0, -2, 8], [Infinity, Infinity, 0, 2], [4, Infinity, Infinity, 0]];
const fwNeg = fwOracle(FW_NEG), fwPath14 = bestSimplePath(FW_NEG, 0, 3); // 1→2→3→4 = 3 − 2 + 2 = 3

// ---------- Amortized analysis (CLRS 17.1–17.2) ----------
/** Doubling table starting at capacity 1: one line per append, then totals. */
function doublingText(n) {
  let cap = 1, used = 0, copies = 0; const lines = [];
  for (let i = 1; i <= n; i++) {
    let copied = 0;
    if (used === cap) { copied = used; cap *= 2; copies += copied; }
    used++;
    lines.push(`Append ${i}: capacity ${cap}, copy ${copied}, total copied ${copies}, actual cost ${copied + 1}`);
  }
  const total = copies + n;
  lines.push(`TOTAL writes+copies = ${total}; average per append = ${n ? (total / n).toFixed(2) : 'not applicable'}`);
  return lines.join(' ');
}
/** Binary counter of `width` bits, `m` increments; Φ = number of 1 bits. */
function counterText(width, m) {
  let x = 0, total = 0; const lines = [];
  const ones = v => v.toString(2).split('').filter(c => c === '1').length;
  for (let op = 1; op <= m; op++) {
    const y = x + 1;
    const flips = ones(x ^ y); // bits that change in x -> x+1
    total += flips;
    lines.push(`Increment ${op}: ${y.toString(2).padStart(width, '0')}, flips ${flips}, Φ=${ones(y)}, amortized ${flips + ones(y) - ones(x)}`);
    x = y;
  }
  lines.push(`Total flips: ${total}; bound: ≤ ${2 * m}`);
  return lines.join(' ');
}

// ---------- BST (CLRS 12), own implementation ----------
const bstIns = (t, k) => !t ? { k, l: null, r: null } : (k < t.k ? { ...t, l: bstIns(t.l, k) } : { ...t, r: bstIns(t.r, k) });
const bstMin = t => t.l ? bstMin(t.l) : t;
const bstDelMin = t => t.l ? { ...t, l: bstDelMin(t.l) } : t.r;
/** CLRS TREE-DELETE: replace a two-child node by its successor node. */
function bstDel(t, k) {
  if (!t) return null;
  if (k < t.k) return { ...t, l: bstDel(t.l, k) };
  if (k > t.k) return { ...t, r: bstDel(t.r, k) };
  if (!t.l) return t.r;
  if (!t.r) return t.l;
  const s = bstMin(t.r);
  return { k: s.k, l: t.l, r: bstDelMin(t.r) };
}
function bstText(t) {
  const lines = [], ino = [];
  const walk = (n, side) => { if (!n) return; lines.push(`${side}: ${n.k}`); walk(n.l, 'L'); walk(n.r, 'R'); };
  const inorder = n => { if (!n) return; inorder(n.l); ino.push(n.k); inorder(n.r); };
  const h = n => n ? 1 + Math.max(h(n.l), h(n.r)) : -1;
  walk(t, 'Root'); inorder(t);
  return `${lines.join(' | ') || '(empty)'} | Inorder: ${ino.join(', ')} | Height (edges): ${h(t)}`;
}
function bstSearch(t, k) { const p = []; while (t) { p.push(t.k); if (t.k === k) return `Search ${k}: ${p.join(' → ')} (found)`; t = k < t.k ? t.l : t.r; } return `Search ${k}: ${p.join(' → ')} (missing)`; }
const BST_KEYS = [8, 3, 10, 1, 6, 14, 4, 7, 13];
let bstT = null; for (const k of BST_KEYS) bstT = bstIns(bstT, k);
bstT = bstDel(bstT, 3);

// ---------- Lomuto partition (CLRS 7.1) ----------
/** Display text after `clicks` presses of Next, for a fresh trace on `a` (1-based i = boundary+1). */
function lomutoText(a0, clicks) {
  const a = [...a0], n = a.length, x = a[n - 1], states = [{ rule: 'initial, i = p − 1', i: -1, A: [...a] }];
  let i = -1;
  for (let j = 0; j < n - 1; j++) { if (a[j] <= x) { i++; [a[i], a[j]] = [a[j], a[i]]; } states.push({ rule: `compared A[${j + 1}] with the pivot x = A[${n}]`, i, A: [...a] }); }
  [a[i + 1], a[n - 1]] = [a[n - 1], a[i + 1]];
  states.push({ rule: 'pivot exchanged into A[i + 1]', i: i + 1, A: [...a] });
  const s = Math.min(clicks, states.length - 1), st = states[s];
  return `Step ${s + 1}/${states.length}: ${st.rule} | i = ${st.i + 1} | A = ${st.A.join(', ')}` + (s === states.length - 1 ? ` | pivot at q = ${i + 2}` : '');
}

// ---------- Dynamic programming (CLRS 15.2, 15.4) ----------
/** Matrix-chain order with first-minimum split; returns cost and parenthesization "(A1 × A2)". */
function matrixChainOracle(p) {
  const n = p.length - 1, m = Array.from({ length: n }, () => Array(n).fill(0)), s = Array.from({ length: n }, () => Array(n).fill(0));
  for (let L = 2; L <= n; L++) for (let i = 0; i + L - 1 < n; i++) {
    const j = i + L - 1; m[i][j] = Infinity;
    for (let k = i; k < j; k++) { const q = m[i][k] + m[k + 1][j] + p[i] * p[k + 1] * p[j + 1]; if (q < m[i][j]) { m[i][j] = q; s[i][j] = k; } }
  }
  const f = (i, j) => i === j ? `A${i + 1}` : `(${f(i, s[i][j])} × ${f(s[i][j] + 1, j)})`;
  return { cost: m[0][n - 1], paren: f(0, n - 1) };
}
const MCO = matrixChainOracle([18, 6, 30, 12, 24, 8, 20]); // page's default "six" dimensions
function lcsLength(x, y) {
  const c = Array.from({ length: x.length + 1 }, () => Array(y.length + 1).fill(0));
  for (let i = 1; i <= x.length; i++) for (let j = 1; j <= y.length; j++) c[i][j] = x[i - 1] === y[j - 1] ? c[i - 1][j - 1] + 1 : Math.max(c[i - 1][j], c[i][j - 1]);
  return c[x.length][y.length];
}
const isSubseq = (s, t) => { let i = 0; for (const ch of t) if (ch === s[i]) i++; return i === s.length; };
const LCS_X = 'ABCBDAB', LCS_Y = 'BDCABA'; // CLRS Fig. 15.8 strings; LCS length 4 (e.g. BCBA)

// ---------- Approximation algorithms (CLRS 35.3, 35.5) ----------
/** Greedy set cover (first index wins ties) and exact minimum by brute force. */
function setCoverOracle(U, S) {
  const cov = new Set(), picks = [];
  while (cov.size < U.length) {
    let best = -1, gain = 0;
    S.forEach((s, i) => { const g = s.filter(x => !cov.has(x)).length; if (!picks.includes(i) && g > gain) { best = i; gain = g; } });
    picks.push({ i: best, gain }); S[best].forEach(x => cov.add(x));
  }
  let opt = Infinity;
  for (let mask = 1; mask < 1 << S.length; mask++) {
    const u = new Set(S.filter((_, j) => mask >> j & 1).flat());
    if (U.every(x => u.has(x))) opt = Math.min(opt, S.filter((_, j) => mask >> j & 1).length);
  }
  return { picks, opt, ratio: picks.length / opt };
}
const SC = setCoverOracle([1, 2, 3, 4, 5, 6], [[1, 2, 3], [3, 4], [4, 5, 6], [1, 6]]); // page's "small" example
/** CLRS APPROX-SUBSET-SUM with δ = ε/2n, plus exact optimum by a reachable-sums DP. */
function subsetOracle(vals, t, eps) {
  const delta = eps / (2 * vals.length);
  const trimL = L => { const out = []; let last = null; for (const y of [...new Set(L)].sort((a, b) => a - b)) if (last === null || y > last * (1 + delta)) { out.push(y); last = y; } return out; };
  let L = [0];
  for (const x of vals) L = trimL([...L, ...L.map(y => y + x)]).filter(y => y <= t);
  const best = Math.max(...L);
  const reach = new Set([0]); for (const x of vals) for (const y of [...reach]) if (y + x <= t) reach.add(y + x);
  const opt = Math.max(...reach);
  return { best, opt, delta, size: L.length };
}
const SS_EPS = 0.6, SS = subsetOracle([6, 8, 11, 14], 25, SS_EPS); // page's "tight" example

// ---------- Order-statistic / interval queries (CLRS 14) ----------
const OS_KEYS = [4, 8, 12, 16, 20, 24, 28, 32, 36];
const osSelectK = k => [...OS_KEYS].sort((a, b) => a - b)[k - 1];
const osRankOf = key => [...OS_KEYS].sort((a, b) => a - b).indexOf(key) + 1;
const INTERVALS = [[1, 5], [4, 9], [8, 10], [12, 18], [15, 20], [21, 25], [24, 30]];
const overlapping = (lo, hi) => INTERVALS.filter(([a, b]) => a <= hi && lo <= b);

// ---------- Leaf-oriented 2–3 tree height ----------
/** All leaves at depth h and internal nodes have 2–3 children, so 2^h ≤ n ≤ 3^h; returns h if unique. */
function twoThreeHeight(n) {
  const hs = []; for (let h = 0; h <= 20; h++) if (2 ** h <= n && n <= 3 ** h) hs.push(h);
  if (hs.length !== 1) throw Error('height not determined by leaf count');
  return hs[0];
}
const BD_KEYS = [70, 90, 50, 80, 95, 20, 65, 85], BD_DEL = 50; // page's default scenario
const BD_LEFT = BD_KEYS.filter(k => k !== BD_DEL).length;     // 7 leaves -> height 2 (4 ≤ 7 ≤ 9)

// ---------- 3-CNF-SAT -> CLIQUE (CLRS 34.5.1) ----------
const lit = (v, pos) => ({ v, pos });
// Page's default formula: (¬x1 ∨ x2 ∨ ¬x3) ∧ (x1 ∨ ¬x2 ∨ x3) ∧ (x1 ∨ x2 ∨ ¬x3)
const CNF = [[lit(0, false), lit(1, true), lit(2, false)], [lit(0, true), lit(1, false), lit(2, true)], [lit(0, true), lit(1, true), lit(2, false)]];
const sat = (f, a) => f.every(c => c.some(l => a[l.v] === l.pos));
function hasKClique(f) { // one vertex per clause, pairwise non-contradictory (k = #clauses)
  const go = (ci, chosen) => ci === f.length ? true : f[ci].some(l => chosen.every(m => !(m.v === l.v && m.pos !== l.pos)) && go(ci + 1, [...chosen, l]));
  return go(0, []);
}
const CNF_ASSIGN = [false, true, false]; // x1 changed from True (load) to False
const CNF_SAT_HERE = sat(CNF, CNF_ASSIGN); // C2 = (F ∨ F ∨ F) -> false
const CNF_SATISFIABLE = [0, 1, 2, 3, 4, 5, 6, 7].some(m => sat(CNF, [!!(m & 1), !!(m & 2), !!(m & 4)]));
const CNF_N = CNF.flat().length, CNF_K = CNF.length;

// ---------- Clique <-> complement vertex cover (CLRS 34.5.2) ----------
function cliqueCover(n, edges, K) {
  const E = new Set(edges.map(([u, v]) => `${Math.min(u, v)}:${Math.max(u, v)}`)), has = (u, v) => E.has(`${Math.min(u, v)}:${Math.max(u, v)}`);
  const clique = K.every((u, i) => K.slice(i + 1).every(v => has(u, v)));
  const rest = [...Array(n).keys()].filter(i => !K.includes(i));
  let cover = true; for (let u = 0; u < n; u++) for (let v = u + 1; v < n; v++) if (!has(u, v) && !rest.includes(u) && !rest.includes(v)) cover = false;
  let anyOfSize = false; const go = (s, ch) => { if (ch.length === K.length) { if (ch.every((u, i) => ch.slice(i + 1).every(v => has(u, v)))) anyOfSize = true; return; } for (let i = s; i < n; i++) go(i + 1, [...ch, i]); };
  go(0, []);
  return { clique, cover, rest, anyOfSize };
}
const resultText = (labels, K, r) => `K = {${K.map(i => labels[i]).join(', ') || '(empty)'}} (size ${K.length}). Complement candidate V \\ K = {${r.rest.map(i => labels[i]).join(', ') || '(empty)'}} (size ${r.rest.length}). Clique valid: ${r.clique}. Complement vertex cover valid: ${r.cover}. Equivalence holds: ${r.clique === r.cover}.`;
const F_LABELS = ['a', 'b', 'c', 'd', 'e', 'f', 'g'];
const F_EDGES = [[1, 2], [1, 4], [1, 6], [2, 4], [2, 6], [4, 6], [0, 1], [0, 2], [0, 5], [2, 3], [3, 4], [5, 6]];
const F_K = [0, 1, 2, 4, 6]; // initial {b,c,e,g} plus vertex a
const C4_LABELS = ['a', 'b', 'c', 'd'], C4_EDGES = [[0, 1], [1, 2], [2, 3], [3, 0]], C4_K = [0, 1, 2];

export const FIGURES_A = {
  'visualizations/amortized.html': [
    {
      name: 'doubling table for n = 5 appends: 7 copies, 12 total work',
      readouts: ['#out'],
      input: [{ fill: '#n', value: '5' }, { click: '#run' }],
      expect: { '#out': doublingText(5) },
      reset: [{ click: '#reset' }],
    },
    {
      name: 'binary counter, 4 bits, 10 increments',
      readouts: ['#count-out'],
      input: [{ fill: '#increments', value: '10' }, { click: '#count-run' }],
      expect: { '#count-out': counterText(4, 10) },
      reset: [{ click: '#count-reset' }],
    },
  ],
  'visualizations/approximation-lab.html': [
    {
      name: 'greedy set cover on the smaller universe uses 2 sets, minimum is 2',
      readouts: ['#set-output', '#set-details', '#set-provenance'],
      setup: [{ click: '#beyond summary' }], // the widget is in a closed <details>
      input: [{ select: '#set-example', value: 'small' }, { click: '#set-all' }],
      expect: {
        '#set-output': `Greedy selected ${SC.picks.length} set(s); covered 6/6 elements. Exact minimum: ${SC.opt} sets; ratio ${SC.ratio.toFixed(2)}.`,
        '#set-details': t => { const m = t.match(/^Last choice: S(\d+) adds (\d+) new element\(s\)\.$/); return !!m && Number(m[2]) === SC.picks.at(-1).gain; },
      },
      reset: [{ click: '#set-source' }],
    },
    {
      name: 'APPROX-SUBSET-SUM on 6,8,11,14 (t = 25) with ε = 0.6',
      readouts: ['#subset-output', '#subset-details', '#epsilon-label'],
      setup: [{ click: '#beyond summary' }], // the widget is in a closed <details>
      input: [{ select: '#subset-data', value: 'tight' }, { range: '#epsilon', value: SS_EPS }],
      expect: {
        '#epsilon-label': SS_EPS.toFixed(2),
        '#subset-output': `Approximate sum: ${SS.best}. Exact optimal sum: ${SS.opt}. Ratio: ${(SS.best ? SS.opt / SS.best : 1).toFixed(3)}. Bound: ${(1 + SS_EPS).toFixed(2)}.`,
        '#subset-details': `Original practice instance. δ = ${SS.delta.toFixed(4)}; final list size = ${SS.size}; bound satisfied: ${SS.opt / SS.best <= 1 + SS_EPS}.`,
      },
      reset: [{ click: '#subset-reset' }],
    },
  ],
  // No reset button: "reset" re-enters the load-time input values (rank 5, key 24; interval [11, 13]).
  'visualizations/augmented-trees.html': [
    {
      name: 'OS-SELECT rank 7 and OS-RANK of key 32',
      readouts: ['#order-output', '#rank-value'],
      input: [{ range: '#rank', value: 7 }, { fill: '#rank-key', value: '32' }],
      expect: { '#rank-value': '7', '#order-output': `The 7-th smallest key is ${osSelectK(7)}. Key 32 has global rank ${osRankOf(32)}.` },
      reset: null, // no reset control on this page,
    },
    {
      name: 'interval search for [26, 27] finds its only overlap',
      readouts: ['#interval-output'],
      input: [{ fill: '#high', value: '27' }, { fill: '#low', value: '26' }],
      expect: { '#interval-output': (() => { const o = overlapping(26, 27); if (o.length !== 1) throw Error('expected a unique overlap'); return `Overlapping interval found: [${o[0].join(', ')}]; overlap verified = true.`; })() },
      reset: null, // no reset control on this page,
    },
  ],
  'visualizations/balanced-deletion.html': [
    {
      name: '2–3 tree: deleting 50 from the 8-leaf default leaves 7 leaves at height 2',
      readouts: ['#state', '#queue', '#provenance'],
      input: [{ click: '#next-delete' }, { click: '#last-step' }],
      expect: {
        '#state': `Deletion of ${BD_DEL}: completed tree. Leaf-oriented 2–3 | Keys (leaves): ${BD_LEFT} | Height: ${twoThreeHeight(BD_LEFT)} edge(s) | All invariants: PASS`,
        '#queue': 'No scenario deletions remaining; choose any key below.',
      },
      reset: [{ click: '#reset' }],
    },
  ],
  'visualizations/bst.html': [
    {
      name: 'build, delete a two-child node (successor case), then search',
      readouts: ['#tree', '#search-path'],
      input: [{ fill: '#initial', value: BST_KEYS.join(',') }, { click: '#build' }, { fill: '#key', value: '3' }, { click: '#remove' }, { fill: '#key', value: '7' }, { click: '#find' }],
      expect: { '#tree': norm(bstText(bstT)), '#search-path': bstSearch(bstT, 7) },
      reset: [{ click: '#reset' }],
    },
  ],
  'visualizations/clique-cover.html': [
    {
      name: 'x1 = False fails the formula, yet a global 3-clique exists',
      readouts: ['#verdict', '#witness', '#global-result'],
      input: [{ select: '#x0', value: '0' }, { click: '#show-global' }],
      expect: {
        '#verdict': CNF_SAT_HERE ? /satisfies all three/ : 'Current assignment: does not satisfy all three clauses. A different assignment may satisfy the formula.',
        '#witness': `Selected clique size: ${hasKClique(CNF) ? CNF_K : 0}; target k = ${CNF_K}.`,
        '#global-result': CNF_SATISFIABLE ? 'A global 3-clique exists even if this assignment fails. The formula is satisfiable.' : 'No 3-clique exists; the formula is unsatisfiable.',
      },
      reset: [{ click: '#reset' }],
    },
    {
      name: 'complement view: V minus a 3-clique is a valid vertex cover of size n − k',
      readouts: ['#witness', '#graph-caption'],
      input: [{ select: '#graph-mode', value: 'cover' }],
      expect: { '#witness': `Complement vertex cover size: ${CNF_N - CNF_K}; target n−k = ${CNF_N - CNF_K}; valid: ${hasKClique(CNF)}.` },
      reset: [{ click: '#reset' }],
    },
  ],
  'visualizations/dynamic-programming.html': [
    {
      name: 'matrix-chain optimum for 18,6,30,12,24,8,20',
      readouts: ['#chain-result'],
      input: [{ click: '#chain-all' }],
      expect: { '#chain-result': `Subchain length 6. Optimal scalar multiplications: ${MCO.cost}. Parenthesization: ${MCO.paren}.` },
      reset: [{ click: '#chain-reset' }],
    },
    {
      name: 'LCS of ABCBDAB and BDCABA has length 4',
      readouts: ['#lcs-result', '#lcs-invariant'],
      input: [{ fill: '#x', value: LCS_X }, { fill: '#y', value: LCS_Y }, { click: '#lcs-apply' }, { click: '#lcs-all' }],
      expect: {
        '#lcs-result': t => {
          const m = t.match(/^Completed (\d+) of (\d+) rows\. LCS length: (\d+)\. One LCS: (.*)\.$/);
          const L = lcsLength(LCS_X, LCS_Y);
          return !!m && +m[1] === LCS_X.length && +m[2] === LCS_X.length && +m[3] === L && m[4].length === L && isSubseq(m[4], LCS_X) && isSubseq(m[4], LCS_Y);
        },
        '#lcs-invariant': 'Reconstructed subsequence belongs to both inputs: true',
      },
      reset: [{ click: '#lcs-reset' }],
    },
  ],
  'visualizations/figure34-15.html': [
    {
      name: 'adding vertex a to the 4-clique breaks both the clique and the complement cover',
      readouts: ['#step', '#result'],
      input: [{ click: '#vertex-checks input[aria-label="Include vertex a in proposed clique"]' }],
      expect: {
        '#step': 'Step 3: verify all pairs in K and every edge of the complement graph.',
        '#result': resultText(F_LABELS, F_K, cliqueCover(7, F_EDGES, F_K)),
      },
      reset: [{ click: '#reset' }],
    },
    {
      name: 'four-cycle: {a,b,c} is not a clique and no 3-clique exists',
      readouts: ['#step', '#result', '#provenance'],
      input: [{ select: '#example', value: 'cycle' }, { click: '#vertex-checks input[aria-label="Include vertex c in proposed clique"]' }, { click: '#find' }],
      expect: {
        '#result': resultText(C4_LABELS, C4_K, cliqueCover(4, C4_EDGES, C4_K)),
        '#step': cliqueCover(4, C4_EDGES, C4_K).anyOfSize ? /^Step 3/ : 'No clique of size 3 exists in the selected graph.',
      },
      reset: [{ click: '#source-reset' }],
    },
  ],
  'visualizations/floyd-warshall.html': [
    {
      name: 'final round: shortest 1→4 path uses the negative edge, distance 3',
      readouts: ['#stage-status', '#path-output'],
      input: [{ click: '#all' }],
      expect: {
        '#stage-status': `After round k = 4: intermediate vertices may come from {1,…,4}. ${fwNeg.improved[3]} matrix entries improved.`,
        '#path-output': (() => { if (fwPath14.cost !== fwNeg.dist[0][3]) throw Error('oracles disagree'); return `Shortest currently permitted path: ${fwPath14.path.map(x => x + 1).join(' → ')}. Distance: ${fwPath14.cost}.`; })(),
      },
      reset: [{ click: '#reset' }],
    },
  ],
  'visualizations/foundations.html': [
    {
      name: 'Lomuto partition of the default array runs to the pivot exchange',
      readouts: ['#partition-out'],
      input: [{ click: '#partition-next', times: 6 }],
      expect: { '#partition-out': lomutoText([8, 3, 4, 1, 6, 2], 6) },
      reset: [{ click: '#partition-reset' }],
    },
    {
      name: 'Lomuto partition of 5,9,2,7,4 after two comparisons',
      readouts: ['#partition-out'],
      input: [{ fill: '#array', value: '5,9,2,7,4' }, { click: '#partition-run' }, { click: '#partition-next', times: 2 }],
      expect: { '#partition-out': lomutoText([5, 9, 2, 7, 4], 2) },
      reset: [{ fill: '#array', value: '8,3,4,1,6,2' }, { click: '#partition-reset' }],
    },
  ],
};
