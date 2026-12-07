// Per-figure checks, part C. Expected values come from the independent oracles below, not from site code.
// Graph/matrix/key inputs are the pages' documented example inputs, transcribed by hand; every displayed result
// (distances, paths, sums, products, tree shapes, covers) is recomputed here.

const norm = s => String(s).replace(/\s+/g, ' ').trim();
/** Removes thousands separators (en-US comma or narrow/no-break spaces) between digit groups. */
const plainNumbers = s => norm(s).replace(/(\d)[,  ](?=\d{3}(?!\d))/g, '$1');

// ---------- Single-source shortest paths (vertices 0-based; pages show 1-based) ----------
/** Bellman–Ford: |V|−1 rounds over the edge list; returns distances and predecessors. */
function bellmanFordOracle(n, edges, s) {
  const d = Array(n).fill(Infinity), p = Array(n).fill(null); d[s] = 0;
  for (let r = 1; r < n; r++) for (const [u, v, w] of edges) if (d[u] + w < d[v]) { d[v] = d[u] + w; p[v] = u; }
  return { d, p };
}
/** Plain O(V²) Dijkstra; also returns the finalisation order. */
function dijkstraOracle(n, edges, s) {
  const d = Array(n).fill(Infinity), p = Array(n).fill(null), done = Array(n).fill(false), order = []; d[s] = 0;
  for (;;) {
    let u = -1; for (let i = 0; i < n; i++) if (!done[i] && d[i] < Infinity && (u < 0 || d[i] < d[u])) u = i;
    if (u < 0) break; done[u] = true; order.push(u);
    for (const [a, v, w] of edges) if (a === u && d[u] + w < d[v]) { d[v] = d[u] + w; p[v] = u; }
  }
  return { d, p, order };
}
const tracePathOracle = (p, s, t) => { const out = [t]; while (out[0] !== s) out.unshift(p[out[0]]); return out; };
// "Nonnegative edges" sample graph of shortest-paths.html, source vertex 1 (index 0).
const SP_GRAPH = { n: 5, edges: [[0,1,4],[0,2,2],[2,1,1],[1,3,5],[2,3,8],[3,4,2],[1,4,12]] };
const spPathText = ({ d, p }, t) =>
  `Current discovered path: ${tracePathOracle(p, 0, t).map(x => x + 1).join(' → ')}. Cost ${d[t]}.`;
const SP_BF = bellmanFordOracle(SP_GRAPH.n, SP_GRAPH.edges, 0);   // d = [0,3,2,8,10]
const SP_DJ = dijkstraOracle(SP_GRAPH.n, SP_GRAPH.edges, 0);

// ---------- Most reliable path: brute force over all simple paths, maximise the product ----------
function bestProductPath(edges, s, t) {
  let best = { prob: -1, path: null, probs: null };
  const walk = (u, path, probs, prob) => {
    if (u === t) { if (prob > best.prob) best = { prob, path: [...path], probs: [...probs] }; return; }
    for (const [a, b, r] of edges) if (a === u && !path.includes(b)) walk(b, [...path, b], [...probs, r], prob * r);
  };
  walk(s, [s], [], 1);
  return best;
}
const RP_EDGES = [['a','b',0.5],['b','d',0.5],['a','c',0.8],['c','d',0.4],['a','d',0.3]];
const RP_BEST = bestProductPath(RP_EDGES, 'a', 'd');               // a→c→d, 0.8·0.4 = 0.32 (vs 0.25, 0.30)
const rpBits = r => -Math.log2(r);

// ---------- Tiled matrix product: fetch-count model as stated in the page prose ----------
/** Untiled: 2 fetches per scalar multiply (2n³). Tiled: (n/b)³ tile products × 2 tiles × b² entries.
 *  Storage: two input tiles + one accumulator = 3b². */
function tiledModelText(n, b) {
  const q = n / b, naive = 2 * n ** 3, tiled = 2 * q ** 3 * b * b;
  return `n=${n}, b=${b}, q=n/b=${q} Scalar multiplication terms: ${n ** 3} Block products: ${q ** 3} ` +
    `Untiled input fetches, no reuse (idealized): ${naive} Tiled input fetches (idealized): ${tiled} ` +
    `Ideal fetch reduction: ${naive / tiled}× Storage for two input + accumulator tiles: ${3 * b * b} elements`;
}

// ---------- Output-stationary systolic array ----------
const matmul = (A, B) => A.map((row, i) => B[0].map((_, j) => row.reduce((s, a, k) => s + a * B[k][j], 0)));
/** Skewed schedule: A(i,k) and B(k,j) meet at PE(i,j) on beat i+j+k (0-based), so there are 3n−2 beats and
 *  the last beat has only PE(n,n) with k = n. */
function systolicFinalText(A, B) {
  const n = A.length, beats = 3 * n - 2, a = A[n-1][n-1], b = B[n-1][n-1];
  return `Beat ${beats} of ${beats} | Active PE MACs: 1 PE(${n},${n}) receives A(${n},${n})=${a} and B(${n},${n})=${b}; ` +
    `accumulates ${a * b} Final target C = ${JSON.stringify(matmul(A, B))} Total products = ${n ** 3}, modeled beats = ${beats}`;
}
const SYS_A = [[2,-1,0],[1,3,2],[0,4,1]], SYS_B = [[1,2,0],[0,1,3],[2,-2,1]];  // "3×3 signed example" preset

// ---------- Parallel algorithms ----------
/** Tree reduction model of the page: a copy round (n ops), log2 n pairwise rounds (n/2, n/4, …, 1), an output
 *  round (1 op). Work = n + (n−1) + 1 = 2n, depth = log2 n + 2; p processors take Σ⌈ops/p⌉ rounds. */
function reductionModel(xs, p) {
  const ops = [xs.length]; for (let m = xs.length / 2; m >= 1; m /= 2) ops.push(m); ops.push(1);
  return { sum: xs.reduce((a, b) => a + b, 0), work: ops.reduce((a, b) => a + b, 0), depth: ops.length,
    procRounds: ops.reduce((t, o) => t + Math.ceil(o / p), 0) };
}
const PA_NUMS = [2,7,1,8,2,8,1,8];
const PA_RED = reductionModel(PA_NUMS, 4);                          // sum 37, W 16, T 5, 2+1+1+1+1 = 6 rounds
/** Brent-style schedule of rounds x_i on p processors. */
function scheduleText(xs, p) {
  const steps = xs.reduce((t, x) => t + Math.ceil(x / p), 0), work = xs.reduce((a, b) => a + b, 0);
  const lower = Math.max(work / p, xs.filter(x => x > 0).length);
  return `Total steps Σ⌈xᵢ/p⌉ = ${steps} ≤ x/p + t = ${work}/${p} + ${xs.length} = ${(work / p + xs.length).toFixed(2)} ` +
    `Lower bound max(x/p, rounds with work) = ${lower.toFixed(2)}.`;
}

// ---------- Red–black tree: CLRS RB-INSERT with insert fixup, counting rotations ----------
function rbBuild(keys) {
  const NIL = { color: 'B' }; let root = NIL, rotations = 0;
  const rot = (x, dir) => {            // dir 'L': left-rotate x; 'R': right-rotate x
    rotations++; const o = dir === 'L' ? 'right' : 'left', s = dir === 'L' ? 'left' : 'right';
    const y = x[o]; x[o] = y[s]; if (y[s] !== NIL) y[s].p = x; y.p = x.p;
    if (x.p === NIL) root = y; else if (x === x.p[s]) x.p[s] = y; else x.p[o] = y;
    y[s] = x; x.p = y;
  };
  for (const k of keys) {
    rotations = 0;
    const z = { key: k, left: NIL, right: NIL, color: 'R' }; let y = NIL, x = root;
    while (x !== NIL) { y = x; x = k < x.key ? x.left : x.right; }
    z.p = y; if (y === NIL) root = z; else if (k < y.key) y.left = z; else y.right = z;
    let c = z;
    while (c.p.color === 'R') {
      const g = c.p.p, side = c.p === g.left ? 'left' : 'right', other = side === 'left' ? 'right' : 'left';
      const u = g[other];
      if (u.color === 'R') { c.p.color = 'B'; u.color = 'B'; g.color = 'R'; c = g; }
      else {
        if (c === c.p[other]) { c = c.p; rot(c, side === 'left' ? 'L' : 'R'); }
        c.p.color = 'B'; c.p.p.color = 'R'; rot(c.p.p, side === 'left' ? 'R' : 'L');
      }
    }
    root.color = 'B';
  }
  const height = t => t === NIL ? 0 : 1 + Math.max(height(t.left), height(t.right));   // edges to deepest NIL
  const bh = t => t === NIL ? 0 : (t.left.color === 'B' ? 1 : 0) + bh(t.left);        // black nodes below t (NIL counted as the last one)
  return { n: keys.length, h: height(root), bh: bh(root), lastRotations: rotations };
}
function rbCountsText(keys) {
  const r = rbBuild(keys);
  return `n = ${r.n} internal nodes; height h = ${r.h} (edges from the root to the deepest NIL leaf); bh(root) = ${r.bh} ` +
    `(black nodes below the root, NIL counted); Lemma 13.1 form: n ≥ 2^⌈h/2⌉ − 1 = ${2 ** Math.ceil(r.h / 2) - 1}; ` +
    `rotations in this insertion: ${r.lastRotations}; properties VALID.`;
}
const RB_MIXED = [10,20,30,15,25,5,1,6,14,16];

// ---------- Reductions map: BFS over Figure 34.13's reduction tree ----------
const RM_LABEL = { circuit:'CIRCUIT-SAT', sat:'SAT', cnf:'3-CNF-SAT', clique:'CLIQUE', cover:'VERTEX-COVER', ham:'HAM-CYCLE', tsp:'TSP', subset:'SUBSET-SUM' };
const RM_EDGES = [['circuit','sat'],['sat','cnf'],['cnf','clique'],['clique','cover'],['cover','ham'],['ham','tsp'],['cnf','subset']];
function bfsPath(edges, s, t) {
  const par = new Map([[s, null]]), q = [s];
  for (let i = 0; i < q.length; i++) for (const [a, b] of edges) if (a === q[i] && !par.has(b)) { par.set(b, a); q.push(b); }
  const path = []; for (let v = t; v != null; v = par.get(v)) path.unshift(v); return path;
}
const RM_PATH = bfsPath(RM_EDGES, 'circuit', 'subset').map(x => RM_LABEL[x]);

// ---------- 3-CNF-SAT → SUBSET-SUM (CLRS §34.5.5 construction) ----------
// Formula from the page: C1 = x1∨x2∨¬x3, C2 = x1∨¬x2∨x3, C3 = x1∨¬x2∨¬x3, C4 = ¬x1∨x2∨¬x3.
const SS_CLAUSES = [[1,2,-3],[1,-2,3],[1,-2,-3],[-1,2,-3]];
/** Sum digits: one per variable (always 1) and, per clause, true-literal count plus the largest filler subset of {1,2}
 *  that does not exceed 4. */
function subsetSumOracle(a) {
  const counts = SS_CLAUSES.map(c => c.filter(l => (a[Math.abs(l) - 1] === 1) === (l > 0)).length);
  const fill = c => Math.max(...[0, 1, 2, 3].filter(f => c + f <= 4));
  const digits = [1, 1, 1, ...counts.map(c => c + fill(c))];
  return { counts, number: digits.join(''), firstFalse: counts.findIndex(c => c === 0) };
}
const SS = subsetSumOracle([0, 1, 0]);                               // C2 has no true literal → digit 3 → 1114344

// ---------- 2–3 tree: height is forced by 2^h ≤ n ≤ 3^h ----------
function forcedHeight23(n) {
  const hs = []; for (let h = 0; 2 ** h <= n; h++) if (3 ** h >= n) hs.push(h);
  if (hs.length !== 1) throw Error('height not forced'); return hs[0];
}
const TT_KEYS = [8,4,12,2,6,10,14,1,3,5,7,9,11,13,15];             // "balanced" preset; 15 leaves → h = 3

// ---------- APPROX-VERTEX-COVER and brute-force optimum ----------
function approxCover(edges, order) {
  const C = new Set(), M = [];
  for (const i of order) { const [u, v] = edges[i]; if (!C.has(u) && !C.has(v)) { C.add(u); C.add(v); M.push(i); } }
  return { size: C.size, matching: M.length };
}
function minCover(n, edges) {
  let best = n;
  for (let m = 0; m < 1 << n; m++) if (edges.every(([u, v]) => (m >> u & 1) || (m >> v & 1)))
    best = Math.min(best, m.toString(2).split('1').length - 1);
  return best;
}
const VC_PATH = [[0,1],[1,2],[2,3],[3,4]];                          // "Practice — path (5 vertices)"
const VC_APPROX = approxCover(VC_PATH, [0, 1, 2, 3]), VC_OPT = minCover(5, VC_PATH);   // 4 vs 2

// ---------- Summations (CLRS 3e App. A), own fractions and sums ----------
/** The page's display rule, restated: whole values as integers, others to 6 significant digits. */
const showNum = v => (Number.isInteger(v) && Math.abs(v) < 1e15 ? String(v) : String(Number(v.toPrecision(6)))).replace(/^-/, '−');
const fgcd = (a, b) => (b ? fgcd(b, a % b) : Math.abs(a));
const frac = (n, d) => { const g = fgcd(n, d); return [n / g, d / g]; };
const fsum = (x, y) => frac(x[0] * y[1] + y[0] * x[1], x[1] * y[1]);
const showFrac = ([n, d]) => (d === 1 ? String(n) : `${n}/${d} ≈ ${showNum(n / d)}`);
// Σ k (3/4)^k: ratio at k0 = 4 is (5/4)(3/4) = 15/16; head k = 1..3; tail bound a_4/(1 − 15/16); exact x/(1 − x)².
let SUM_HEAD = [0, 1];
for (let k = 1; k <= 3; k++) SUM_HEAD = fsum(SUM_HEAD, frac(k * 3 ** k, 4 ** k));
const SUM_A4 = frac(4 * 3 ** 4, 4 ** 4), SUM_TAIL = frac(SUM_A4[0] * 16, SUM_A4[1]);
// Σ_{k=3}^{10} k² and the integrals of x² over [2, 10] and [3, 11].
let SUM_SQ = 0; for (let k = 3; k <= 10; k++) SUM_SQ += k * k;
const SQ_LO = (10 ** 3 - 2 ** 3) / 3, SQ_HI = (11 ** 3 - 3 ** 3) / 3;
// Σ_{k=1}^{20} k, kept terms k = 11..20 each ≥ 11, largest term 20.
let SUM_LIN = 0; for (let k = 1; k <= 20; k++) SUM_LIN += k;

export const FIGURES_C = {
  'visualizations/parallel-algorithms.html': [
    {
      name: `Tree reduction of ${PA_NUMS.join(',')} gives sum ${PA_RED.sum}, W = 2n, T = log2 n + 2`,
      readouts: ['#reduce-out', '#reduce-values'],
      input: [{ fill: '#numbers', value: PA_NUMS.join(',') }, { click: '#reduce-run' }],
      expect: {
        '#reduce-out': t => norm(t) === norm(`Round 1/${PA_RED.depth}: Input / parallel copy Operations in round: ${PA_NUMS.length} ` +
          `Full reduction work W=${PA_RED.work} (includes copy/output), depth T=${PA_RED.depth} Sum: ${PA_RED.sum} ` +
          `With 4 processors: exact idealized per-round emulation = ${PA_RED.procRounds} synchronous rounds.`),
      },
      reset: [{ click: '#reduce-reset' }],
    },
    {
      name: 'Scheduling rounds 5,3,1 on p = 2 takes 6 steps, bound 9/2 + 3 = 7.50',
      readouts: ['#sched-out', '#sched-body'],
      input: [{ fill: '#rounds', value: '5,3,1' }, { fill: '#sched-p', value: '2' }, { click: '#sched-run' }],
      expect: { '#sched-out': scheduleText([5, 3, 1], 2) },
      reset: [{ click: '#sched-reset' }],
    },
  ],
  'visualizations/red-black-tree.html': [
    {
      name: 'Inserting the mixed preset gives the CLRS red–black tree height, black-height and rotation count',
      readouts: ['#state', '#counts', '#events'],
      input: [{ click: '#all' }],
      expect: { '#state': /^After inserting 16: /, '#counts': rbCountsText(RB_MIXED) },
      reset: [{ click: '#reset' }],
    },
    {
      name: 'Inserting 1..10 in ascending order gives the CLRS red–black tree shape statistics',
      readouts: ['#state', '#counts', '#events'],
      input: [{ select: '#preset', value: 'ascending' }, { click: '#all' }],
      expect: { '#state': /^After inserting 10: /, '#counts': rbCountsText([1,2,3,4,5,6,7,8,9,10]) },
      reset: [{ select: '#preset', value: 'mixed' }, { click: '#reset' }],
    },
  ],
  'visualizations/reductions-map.html': [
    {
      name: `Reduction path CIRCUIT-SAT to SUBSET-SUM is ${RM_PATH.join(' → ')}`,
      readouts: ['#state', '#path-details', '#provenance'],
      input: [{ select: '#to', value: 'subset' }, { click: '#show-all' }],
      expect: {
        '#path-details': `Path: ${RM_PATH.join(' → ')}. All arrows along this route highlighted. Polynomial-time reducibility composes.`,
        '#state': t => t.startsWith(`Step ${RM_PATH.length - 1}/${RM_PATH.length - 1}: ${RM_PATH.at(-2)} ≤ₚ ${RM_PATH.at(-1)}`),
      },
      reset: [{ click: '#reset-source' }],
    },
  ],
  'visualizations/reliable-paths.html': [
    {
      name: `Most reliable a→d route is ${RP_BEST.path.join('→')} with probability ${RP_BEST.prob.toFixed(2)}`,
      readouts: ['#result', '#trace'],
      input: [{ fill: '#edges', value: RP_EDGES.map(e => e.join(',')).join('\n') }, { click: '#run' }],
      expect: {
        '#result': t => {
          const m = norm(t).match(/^Most reliable path: (.+?) Edge probabilities: (.+?) Transformed weights −log r: (.+?) = ([\d.]+) Path probability: ([\d.]+)$/);
          return !!m && m[1] === RP_BEST.path.join(' → ') && m[2] === RP_BEST.probs.join(' · ') &&
            m[3] === RP_BEST.probs.map(r => rpBits(r).toFixed(4)).join(' + ') &&
            Math.abs(Number(m[4]) - -Math.log2(RP_BEST.prob)) < 5e-5 && Math.abs(Number(m[5]) - RP_BEST.prob) < 1e-7;
        },
      },
      reset: [{ click: '#reset' }],
    },
  ],
  'visualizations/shortest-paths.html': [
    {
      name: `Bellman–Ford on the nonnegative graph ends with path to 5 of cost ${SP_BF.d[4]}`,
      readouts: ['#stage', '#search-path', '#dist-table', '#updates'],
      input: [{ click: '#last' }],
      expect: {
        '#stage': 'Extra round: nothing would change, so Bellman–Ford returns TRUE and the distances are final.',
        '#search-path': spPathText(SP_BF, 4),
      },
      reset: [{ click: '#reset' }],
    },
    {
      name: `Dijkstra on the nonnegative graph finalizes vertex ${SP_DJ.order.at(-1) + 1} last with d = ${SP_DJ.d[4]}`,
      readouts: ['#stage', '#search-path', '#dist-table', '#updates'],
      input: [{ select: '#algorithm', value: 'dijkstra' }, { click: '#last' }],
      expect: {
        // Step n finalizes the farthest vertex; vertex 5 has no outgoing arcs, so nothing improves.
        '#stage': `Step ${SP_DJ.order.length}: finalize vertex ${SP_DJ.order.at(-1) + 1}. 0 distance estimate(s) improved.`,
        '#search-path': spPathText(SP_DJ, 4),
      },
      reset: [{ select: '#algorithm', value: 'bellman' }, { click: '#reset' }],
    },
  ],
  'visualizations/subset-sum.html': [
    {
      name: `Assignment x = (0,1,0) leaves C2 unsatisfied: selected sum ${SS.number} ≠ 1114444`,
      readouts: ['#result-state', '#result-number', '#explanation', '#final-gate', '#gate-1', '#clause-1'],
      input: [{ select: '#input-0', value: '0' }, { select: '#input-1', value: '1' }],
      expect: {
        '#result-number': SS.number,
        '#result-state': 'Target not reached - unsatisfied clause',
        '#explanation': `Clause C${SS.firstFalse + 1} has no true literals. It contributes 0, and its two fillers add only 1 + 2 = 3. The selected sum cannot equal 1114444.`,
        '#final-gate': 'AND 0',
        '#gate-1': 'OR 0',
      },
      reset: [{ click: '#reset-assignment' }],
    },
  ],
  'visualizations/summations.html': [
    {
      name: `splitting Σ_{k=1}^{20} k at s = 10: sum ${SUM_LIN}, lower bound 10 × 11, upper bound 20 × 20`,
      readouts: ['#split-sum', '#split-lower', '#split-upper', '#split-ratio'],
      input: [{ select: '#split-f', value: 'linear' }, { fill: '#split-n', value: '20' }, { range: '#split-s', value: 10 }],
      expect: { '#split-sum': showNum(SUM_LIN), '#split-lower': showNum(10 * 11), '#split-upper': showNum(20 * 20), '#split-ratio': showNum(SUM_LIN / 110) },
      reset: [{ click: '#split-reset' }],
    },
    {
      name: 'ratio bound for k(3/4)^k from k₀ = 4: r = 15/16, exact sum 12',
      readouts: ['#tail-r', '#tail-head', '#tail-bound', '#tail-total', '#tail-exact'],
      input: [{ select: '#tail-p', value: '1' }, { select: '#tail-x', value: '3/4' }, { fill: '#tail-k0', value: '4' }],
      expect: { '#tail-r': showFrac(frac(15, 16)), '#tail-head': showFrac(SUM_HEAD), '#tail-bound': showFrac(SUM_TAIL),
        '#tail-total': showFrac(fsum(SUM_HEAD, SUM_TAIL)), '#tail-exact': showFrac(frac(3 * 16, 4)) },
      reset: [{ click: '#tail-reset' }],
    },
    {
      name: `integral bounds for Σ_{k=3}^{10} k²: ${SUM_SQ} between ∫_2^10 and ∫_3^11 of x²`,
      readouts: ['#int-sum', '#int-lower', '#int-upper', '#int-gap'],
      input: [{ select: '#int-f', value: 'square' }, { fill: '#int-m', value: '3' }, { fill: '#int-n', value: '10' }],
      expect: { '#int-sum': showNum(SUM_SQ), '#int-lower': showNum(SQ_LO), '#int-upper': showNum(SQ_HI), '#int-gap': showNum(SQ_HI - SQ_LO),
        '#int-status': t => t.includes('lie above the curve') && t.includes('the lower bound') },
      reset: [{ click: '#int-reset' }],
    },
    {
      name: 'practice rejects an answer that is not a number',
      readouts: ['#practice-prompt', '#practice-feedback'],
      input: [{ fill: '#practice-input', value: 'abc' }, { click: '#practice-check' }],
      expect: { '#practice-feedback': 'Enter a whole number, a fraction such as 7/12, or a decimal.' },
      reset: [{ click: '#practice-reset' }],
    },
  ],
  'visualizations/systolic-array.html': [
    {
      // The output-stationary widget sits in a closed <details>; open it first and close it again on reset.
      name: '3×3 signed example: final beat 3n−2 = 7 and C = A·B',
      readouts: ['#status'],
      setup: [{ click: '#model summary' }], // the widget is in a closed <details>
      input: [{ select: '#preset', value: 'three' }, { click: '#final' }],
      expect: { '#status': norm(systolicFinalText(SYS_A, SYS_B)) },
      reset: [{ select: '#preset', value: 'base' }, { click: '#reset' }],
    },
  ],
  'visualizations/tiled-matmul.html': [
    {
      name: 'n = 1200 with b = 80: 2n³ untiled fetches vs 2n³/b tiled, reduction 80×',
      readouts: ['#readout', '#step'],
      input: [{ select: '#block', value: '80' }],
      expect: {
        '#readout': t => plainNumbers(t) === tiledModelText(1200, 80),
        '#step': t => t.includes(`accumulate across all ${1200 / 80} inner tiles`),
      },
      reset: [{ click: '#reset' }],
    },
  ],
  'visualizations/two-three-tree.html': [
    {
      name: `Inserting the 15-key balanced preset gives height ${forcedHeight23(TT_KEYS.length)} (forced by 2^h ≤ n ≤ 3^h)`,
      readouts: ['#state', '#sequence', '#metrics', '#history'],
      input: [{ click: '#all' }],
      expect: {
        '#metrics': `Keys (leaves) n = ${TT_KEYS.length}; height h = ${forcedHeight23(TT_KEYS.length)} edge(s); invariant check of the completed tree = valid.`,
        '#sequence': `Insertion order: ${TT_KEYS.map(k => `[${k}]`).join(' → ')}. Brackets indicate completed insertions.`,
        '#state': new RegExp(`^Insert ${TT_KEYS.at(-1)}\\b`),
      },
      reset: [{ click: '#reset' }],
    },
  ],
  'visualizations/vertex-cover.html': [
    {
      name: `Path on 5 vertices: approx cover ${VC_APPROX.size} vs optimum ${VC_OPT}`,
      readouts: ['#approx-size', '#opt-size', '#ratio', '#verdict', '#step-caption', '#source-label'],
      input: [{ select: '#example', value: 'path' }, { click: '#all' }],
      expect: {
        '#approx-size': String(VC_APPROX.size),
        '#opt-size': String(VC_OPT),
        '#ratio': (VC_APPROX.size / VC_OPT).toFixed(2),
        '#verdict': `Finished: cover valid = true. ${VC_APPROX.size} ≤ 2 × ${VC_OPT}. The matching has ${VC_APPROX.matching} edge(s).`,
      },
      reset: [{ click: '#reset-source' }],
    },
  ],
};
