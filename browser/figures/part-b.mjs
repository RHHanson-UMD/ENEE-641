// Per-figure checks, part B. Expected values come from the independent oracles below, not from site code.
// Input graphs/presets are copied as data (they are the page's inputs); every expected readout is derived here.

const norm = s => String(s).replace(/\s+/g, ' ').trim();
const range = n => Array.from({ length: n }, (_, i) => i);

// ---------- graph oracles ----------

/** Plain union-find with path halving (deliberately not the page's union-by-height). */
function uf(n) {
  const p = range(n);
  const find = x => { while (p[x] !== x) { p[x] = p[p[x]]; x = p[x]; } return x; };
  return { find, union: (a, b) => { a = find(a); b = find(b); if (a === b) return false; p[a] = b; return true; } };
}

/** Kruskal: edges scanned by (weight, input index); returns totals and the last examined edge. */
function kruskalOracle(n, edges) {
  const order = edges.map((e, i) => [e, i]).sort((x, y) => x[0][2] - y[0][2] || x[1] - y[1]);
  const d = uf(n); let weight = 0, count = 0, last = null;
  for (const [[u, v, w]] of order) { const ok = d.union(u, v); if (ok) { weight += w; count++; } last = { u, v, w, ok }; }
  return { weight, count, last, steps: order.length };
}

/** Prim from vertex 0, lightest crossing edge each time (ties by input index). */
function primOracle(n, edges) {
  const inTree = new Set([0]); let weight = 0, last = null, steps = 0;
  while (inTree.size < n) {
    let best = null;
    edges.forEach(([u, v, w], i) => {
      if (inTree.has(u) === inTree.has(v)) return;
      if (!best || w < best.w || (w === best.w && i < best.i)) best = { u, v, w, i };
    });
    if (!best) break;
    inTree.add(best.u); inTree.add(best.v); weight += best.w; last = best; steps++;
  }
  return { weight, count: steps, last, steps };
}

/** Number of connected components of an undirected graph, optionally ignoring one vertex. */
function components(n, edges, skip = -1) {
  const d = uf(n); edges.forEach(([u, v]) => { if (u !== skip && v !== skip) d.union(u, v); });
  return new Set(range(n).filter(v => v !== skip).map(d.find)).size;
}
/** Articulation points and bridges by brute-force deletion (no low-link). */
function cutStructure(n, edges) {
  const base = components(n, edges);
  const art = range(n).filter(v => components(n, edges, v) > base);
  const bridges = edges.filter((_, i) => components(n, edges.filter((_, j) => j !== i)) > base);
  const deg = Array(n).fill(0); edges.forEach(([u, v]) => { deg[u]++; deg[v]++; });
  return { art, bridges, odd: range(n).filter(v => deg[v] % 2) };
}

/** Directed DFS with ascending neighbour order from root 0, then lowest white vertex. */
function directedDfs(n, edges) {
  const adj = range(n).map(() => []); edges.forEach(([u, v]) => adj[u].push(v)); adj.forEach(a => a.sort((x, y) => x - y));
  const d = Array(n).fill(0), f = Array(n).fill(0); let t = 0, events = 0; const roots = [];
  const visit = u => { d[u] = ++t; events++; for (const v of adj[u]) { events++; if (!d[v]) visit(v); } f[u] = ++t; events++; };
  for (let s = 0; s < n; s++) if (!d[s]) { roots.push(s); visit(s); }
  return { d, f, roots, events, lastTime: t };
}
/** Kahn's algorithm with FIFO queue; also reports whether the topological order is unique. */
function kahn(n, edges) {
  const indeg = Array(n).fill(0), adj = range(n).map(() => []);
  edges.forEach(([u, v]) => { adj[u].push(v); indeg[v]++; }); adj.forEach(a => a.sort((x, y) => x - y));
  const q = range(n).filter(v => !indeg[v]), order = []; let unique = true;
  while (q.length) { if (q.length > 1) unique = false; const u = q.shift(); order.push(u); for (const v of adj[u]) if (--indeg[v] === 0) q.push(v); }
  return { order, unique, acyclic: order.length === n };
}
/** BFS with ascending neighbour order; returns dequeue order. */
function bfsOrder(n, edges, s) {
  const adj = range(n).map(() => []); edges.forEach(([u, v]) => { adj[u].push(v); adj[v].push(u); }); adj.forEach(a => a.sort((x, y) => x - y));
  const seen = new Set([s]), q = [s], order = [], found = [];
  while (q.length) { const u = q.shift(); order.push(u); const nw = adj[u].filter(v => !seen.has(v)); nw.forEach(v => { seen.add(v); q.push(v); }); found.push(nw); }
  return { order, lastFound: found.at(-1) };
}

/** Brute-force TSP: min over all permutations of a closed tour; cost(tour) given by costFn. */
function permutations(a) { if (a.length <= 1) return [a]; return a.flatMap((x, i) => permutations([...a.slice(0, i), ...a.slice(i + 1)]).map(p => [x, ...p])); }
function tourCostBy(tour, costFn) { return tour.reduce((s, u, i) => s + costFn(u, tour[(i + 1) % tour.length]), 0); }
function minTour(labels, costFn) { const [s, ...rest] = labels; return Math.min(...permutations(rest).map(p => tourCostBy([s, ...p], costFn))); }

// ---------- sorting / hashing oracles ----------

/** CLRS MAX-HEAPIFY (0-based) on a[0..size), returns number of swaps. */
function siftDown(a, i, size) { let swaps = 0; for (;;) { const l = 2 * i + 1, r = l + 1; let m = i; if (l < size && a[l] > a[m]) m = l; if (r < size && a[r] > a[m]) m = r; if (m === i) return swaps; [a[i], a[m]] = [a[m], a[i]]; swaps++; i = m; } }
/** Heapsort displayed-step counts: one frame per input, per swap, per heapify call, heap-built, per extract and final. */
function heapOracle(values) {
  const a = values.slice(), n = a.length; let frames = 1; // "Input"
  for (let i = Math.floor(n / 2) - 1; i >= 0; i--) frames += siftDown(a, i, n) + 1; // swaps + "Heapify at node"
  frames += 1; const builtStep = frames, built = a.slice(); // "Max heap built"
  for (let end = n - 1; end > 0; end--) { [a[0], a[end]] = [a[end], a[0]]; frames += 1 + siftDown(a, 0, end); }
  frames += 1; // "Sorted"
  return { builtStep, built, total: frames, sorted: a };
}

/** Stable counting sort of records keyed by small ints; ids are letter+index as the page labels them. */
function countingOracle(keys) {
  const k = Math.max(0, ...keys), counts = Array(k + 1).fill(0); keys.forEach(x => counts[x]++);
  const recs = keys.map((key, i) => ({ key, id: String.fromCharCode(65 + i % 26) + i }));
  const sorted = range(k + 1).flatMap(v => recs.filter(r => r.key === v)); // filter keeps input order: stable
  return 'Frequencies: ' + counts.join(', ') + ' | Stable sorted records: ' + sorted.map(r => r.key + '(' + r.id + ')').join(' → ');
}
/** LSD radix sort, one stable pass per digit place up to the maximum value. */
function radixOracle(values, base) {
  let out = values.slice(); const parts = []; const max = Math.max(0, ...values);
  for (let exp = 1; exp <= max; exp *= base) {
    const digit = x => Math.floor(x / exp) % base;
    out = range(base).flatMap(dg => out.filter(x => digit(x) === dg));
    parts.push('Digit place ' + exp + ': ' + out.join(', '));
  }
  return (parts.join(' | ') || 'Already sorted (all zero)') + ' | Final: ' + out.join(', ');
}

/** Open addressing with h(k,i) = (k mod m + c(i)) mod m. */
function probeOracle(keys, m, quadratic) {
  const T = Array(m).fill(null), traces = [];
  for (const k of keys) {
    const path = []; let ok = false;
    for (let i = 0; i < m; i++) { const j = (k % m + (quadratic ? i * i : i)) % m; path.push(j); if (T[j] === null) { T[j] = k; ok = true; break; } }
    traces.push(k + ': ' + path.join('→') + (ok ? ' inserted' : ' FAILED'));
  }
  return 'Table: ' + T.map((v, i) => '[' + i + '] ' + (v === null ? '—' : v)).join(' | ') + ' Trace: ' + traces.join(' ; ');
}
/** Chaining with insertion at the head of each list. */
function chainOracle(keys, m) {
  const slots = range(m).map(() => []); keys.forEach(k => slots[k % m].unshift(k));
  return 'α=' + (keys.length / m).toFixed(2) + ' | ' + slots.map((c, i) => 'T[' + i + ']: ' + (c.join(' → ') || 'empty')).join(' | ');
}

// ---------- greedy oracles ----------

/** Earliest-finish-first activity selection; returns accepted count and the last activity considered. */
function activityOracle(acts) {
  const order = acts.map((a, i) => [a, i]).sort((x, y) => x[0][1] - y[0][1] || x[0][0] - y[0][0] || x[1] - y[1]);
  let last = -Infinity, count = 0, lastAccepted = false;
  for (const [[s, f]] of order) { lastAccepted = s >= last; if (lastAccepted) { count++; last = f; } }
  return { count, lastId: order.at(-1)[1], lastAccepted };
}
/** Huffman cost = sum of all merged weights; also the merge list (smallest two each time). */
function huffmanOracle(weights) {
  const q = weights.slice(); let cost = 0; const merges = [];
  while (q.length > 1) { q.sort((a, b) => a - b); const a = q.shift(), b = q.shift(); merges.push(a + ' + ' + b + ' = ' + (a + b)); cost += a + b; q.push(a + b); }
  return { cost, merges };
}

// ---------- systolic oracle ----------

/** y = Wx for a 2x3 W, and the last beat of the staggered schedule (row i starts one beat after row i-1). */
function systolicLastBeat(W, x) {
  const y = W.map(r => r.reduce((s, w, j) => s + w * x[j], 0));
  // beat 4 (tick 3): only row 2 is still active, at column 3, completing y2.
  const w = W[1][2], p = w * x[2];
  return 'Beat 4 of 4 PE(2,3): w23·x3 = ' + w + '·' + x[2] + ' = ' + p + ', partial sum ' + y[1] +
    ' Completed this tick: y2=' + y[1] + ' Final outputs: ' + y.join(', ') + ' All six products execute once over four illustrative beats.';
}

// ---------- page data (inputs) ----------
const MST_WEIGHTED = { n: 6, edges: [[0,1,4],[0,2,3],[1,2,2],[1,3,5],[2,3,7],[2,4,8],[3,4,1],[3,5,6],[4,5,2],[1,5,9]] };
const MST_BRIDGE = { n: 5, edges: [[0,1,2],[0,2,4],[1,2,3],[2,3,1],[3,4,5],[1,4,8]] };
const BFS_G = { n: 7, edges: [[0,1],[0,2],[1,3],[2,3],[2,4],[4,5],[3,5]] };
const TOPO_G = { n: 6, edges: [[0,2],[0,3],[1,3],[2,4],[3,4],[3,5],[4,5]] };
const ACTIVITIES = [[0,3],[2,5],[3,6],[5,8],[6,9],[8,11],[9,12],[11,14],[4,7]];
const UNEVEN_TSP = { labels: ['a','b','c','d'], w: { ab: 1, bc: 1, cd: 1, ad: 10, ac: 2, bd: 2 } };
const unevenCost = (u, v) => UNEVEN_TSP.w[[u, v].sort().join('')];

// graph-structure inputs
const GS_N = 6, GS_EDGES = [[0,1],[1,2],[2,0],[2,3],[3,4],[4,5],[5,3]]; // two triangles joined by edge 2-3
const DAG_N = 4, DAG_EDGES = [[0,1],[1,2],[2,3],[0,2],[1,3]];          // contains path 0-1-2-3, so topo order is unique

// ham-tsp: 5-cycle minus edge 1-2 (0-based 0-1)
const HAM_EDGES = [[1,2],[2,3],[3,4],[4,0]];
const hamCost = (u, v) => HAM_EDGES.some(([a, b]) => (a === u && b === v) || (a === v && b === u)) ? 0 : 1;

const sameSet = (a, b) => a.length === b.length && a.every(x => b.includes(x));
const listOf = s => s.trim() === 'none' ? [] : s.split(',').map(x => x.trim());

export const FIGURES_B = {
  'visualizations/mst.html': [
    (() => {
      const k = kruskalOracle(MST_WEIGHTED.n, MST_WEIGHTED.edges); // weight 1+2+2+3+5 = 13
      return {
        name: `Kruskal on the six-vertex graph ends with ${k.count} edges of total weight ${k.weight}`,
        readouts: ['#state', '#edge-count', '#weight', '#compare', '#decision'],
        input: [{ click: '#last' }],
        expect: {
          '#weight': String(k.weight),
          '#edge-count': String(k.count),
          '#state': `Step ${k.steps - 1}: examine edge ${k.last.u + 1}–${k.last.v + 1} (weight ${k.last.w}). ` + (k.last.ok ? 'Accept.' : 'Reject: endpoints are already connected.'),
          '#compare': `Independent exact MST weight for this small graph: ${k.weight}. Final algorithm weight: ${k.weight}.`,
        },
        reset: [{ click: '#reset' }],
      };
    })(),
    (() => {
      const p = primOracle(MST_BRIDGE.n, MST_BRIDGE.edges); // 2+3+1+5 = 11
      return {
        name: `Prim on the bridge graph reaches weight ${p.weight}`,
        readouts: ['#state', '#edge-count', '#weight', '#compare'],
        input: [{ select: '#example', value: 'bridge' }, { select: '#algorithm', value: 'prim' }, { click: '#last' }],
        expect: {
          '#weight': String(p.weight),
          '#edge-count': String(p.count),
          '#state': `Step ${p.steps}: examine edge ${p.last.u + 1}–${p.last.v + 1} (weight ${p.last.w}). Accept.`,
          '#compare': `Independent exact MST weight for this small graph: ${kruskalOracle(MST_BRIDGE.n, MST_BRIDGE.edges).weight}. Final algorithm weight: ${p.weight}.`,
        },
        // Reset button keeps the chosen graph/algorithm, so restore the load-time selections instead.
        reset: [{ select: '#example', value: 'weighted' }, { select: '#algorithm', value: 'kruskal' }, { click: '#reset' }],
      };
    })(),
  ],

  'visualizations/gpu-tpu-figures.html': [
    {
      // Block product: Z_D (row 2, col 2) = X_C·Y_B + X_D·Y_D, by (row i of X)·(column j of Y) on 2x2 blocks.
      name: 'Z_D is X_C·Y_B + X_D·Y_D',
      readouts: ['#block-out'],
      input: [{ select: '#block', value: '3' }],
      expect: { '#block-out': 'ZD = XC · YB + XD · YD Each dot is a b×b BLOCK multiplication; block size b = n/2.' },
      reset: [{ click: '#block-reset' }],
    },
    (() => {
      const W = [[1, 2, 3], [-2, 0, 5]], x = [4, -1, 2]; // y1 = 4-2+6 = 8, y2 = -8+0+10 = 2
      return {
        name: 'weight-stationary array computes y = Wx = (8, 2)',
        readouts: ['#sys-out'],
        input: [{ fill: '#weights1', value: W[0].join(',') }, { fill: '#weights2', value: W[1].join(',') }, { fill: '#inputs', value: x.join(',') },
          { click: '#sys-build' }, { click: '#sys-finish' }],
        expect: { '#sys-out': systolicLastBeat(W, x) },
        reset: [{ click: '#sys-reset' }],
      };
    })(),
  ],

  'visualizations/graph-structure.html': [
    (() => {
      const c = cutStructure(GS_N, GS_EDGES); // art {2,3}, bridge 2-3, odd {2,3}
      return {
        name: 'two triangles joined by an edge: cut vertices 2, 3 and bridge 2–3',
        readouts: ['#result', '#event', '#removal-out'],
        input: [{ fill: '#nodes', value: String(GS_N) }, { fill: '#edges', value: GS_EDGES.map(e => e.join('-')).join(',') }, { click: '#analyze' }],
        expect: {
          '#result': t => {
            const m = t.match(/Articulation vertices: (.*?) Bridge edges: (.*?) Biconnected edge components: .* Odd-degree vertices: (.*?) Euler tour: (.*)$/);
            if (!m) return false;
            const bridges = listOf(m[2]).map(b => b.split('–').map(Number).sort((a, z) => a - z).join('-'));
            return sameSet(listOf(m[1]).map(Number), c.art) &&
              sameSet(bridges, c.bridges.map(e => [...e].sort((a, z) => a - z).join('-'))) &&
              sameSet(listOf(m[3]).map(Number), c.odd) &&
              // two odd vertices, connected: no Euler tour, a trail between them
              m[4] === 'does not exist Euler trail: exists, between ' + c.odd.join(' and ');
          },
        },
        reset: [{ click: '#reset' }],
      };
    })(),
    (() => {
      const r = directedDfs(DAG_N, DAG_EDGES), k = kahn(DAG_N, DAG_EDGES);
      if (!k.acyclic || !k.unique) throw new Error('DAG oracle input must have a unique topological order');
      const lastRoot = r.roots.at(-1);
      return {
        name: 'DFS of a DAG with a Hamiltonian path finds no back edge and orders 0, 1, 2, 3',
        readouts: ['#dfs-step', '#dfs-table'],
        input: [{ fill: '#dfs-n', value: String(DAG_N) }, { fill: '#dfs-edges', value: DAG_EDGES.map(e => e.join('-')).join(',') },
          { click: '#dfs-run' }, { click: '#dfs-end' }],
        expect: {
          '#dfs-step': `Step ${r.events} of ${r.events}, time ${r.lastTime}: finish ${lastRoot}; all its edges are explored and it turns black.`,
          '#dfs-table': t => t.startsWith('d/f so far: ' + range(DAG_N).map(v => v + ' ' + r.d[v] + '/' + r.f[v]).join(', ') + ' Edges classified:') &&
            t.endsWith('DFS forest roots: ' + r.roots.join(', ') + ' Back edges: none, so the digraph is acyclic; decreasing finish time order: ' + k.order.join(', ')),
        },
        reset: [{ click: '#dfs-reset' }],
      };
    })(),
  ],

  'visualizations/graph-traversal.html': [
    (() => {
      const b = bfsOrder(BFS_G.n, BFS_G.edges, 0), last = b.order.at(-1);
      return {
        name: 'BFS from vertex 1 processes 1 → 2 → 3 → 4 → 5 → 6',
        readouts: ['#status', '#record', '#summary', '#queue'],
        input: [{ click: '#last' }],
        expect: {
          '#record': 'Processed order: ' + b.order.map(v => v + 1).join(' → ') + '.',
          '#status': `Step ${b.order.length}: dequeue ${last + 1} and discover ` + (b.lastFound.length ? b.lastFound.map(v => v + 1).join(', ') : 'no new vertices') + '.',
          '#summary': 'Traversal complete.',
          '#queue': 'empty',
        },
        reset: [{ click: '#reset' }],
      };
    })(),
    (() => {
      const k = kahn(TOPO_G.n, TOPO_G.edges);
      return {
        name: 'in-degree peeling gives a full topological order',
        readouts: ['#status', '#record', '#summary', '#queue'],
        input: [{ select: '#mode', value: 'topo' }, { click: '#last' }],
        expect: {
          '#record': 'Removal order: ' + k.order.map(v => v + 1).join(' → ') + '. ' + (k.acyclic ? 'Every directed edge points forward in the final order.' : 'A cycle prevents a full order.'),
          '#status': `Step ${k.order.length}: remove vertex ${k.order.at(-1) + 1} and decrement the in-degree counters of its out-neighbours.`,
          '#summary': 'Traversal complete.',
        },
        // The Reset button keeps the selected mode; switching back to BFS re-runs setup at step 0.
        reset: [{ select: '#mode', value: 'bfs' }, { click: '#reset' }],
      };
    })(),
  ],

  'visualizations/greedy.html': [
    (() => {
      const a = activityOracle(ACTIVITIES); // 0-3, 3-6, 6-9, 9-12 → 4
      return {
        name: `activity selection accepts ${a.count} of ${ACTIVITIES.length}`,
        readouts: ['#activity-output', '#activity-note'],
        input: [{ click: '#activity-all' }],
        expect: {
          '#activity-output': `Considered ${ACTIVITIES.length}/${ACTIVITIES.length} events. Accepted ${a.count}. Exact maximum for this example: ${a.count}.`,
          '#activity-note': `Event a${a.lastId + 1} ` + (a.lastAccepted ? 'starts at or after the last accepted finish time and is accepted.' : 'overlaps an accepted event and is discarded.'),
        },
        reset: [{ click: '#activity-reset' }],
      };
    })(),
    (() => {
      const h = huffmanOracle([20, 9, 12, 18, 30]); // 21 + 38 + 51 + 89 = 199
      return {
        name: `Huffman with A = 20 costs ${h.cost} bits`,
        readouts: ['#huff-state', '#huff-score', '#merge-history'],
        input: [{ fill: '#frequencies input', value: '20' }, { click: '#huff-all' }],
        expect: {
          '#huff-score': `B(T) = ${h.cost} bits. Exact optimum by exhaustive merging: ${h.cost} bits.`,
          '#huff-state': 'All merges complete; one prefix-code tree remains.',
          '#merge-history': h.merges.join(' '),
        },
        reset: [{ click: '#huff-reset' }],
      };
    })(),
  ],

  'visualizations/ham-tsp.html': [
    (() => {
      const best = minTour(range(5), hamCost); // a 5-vertex path: one closing nonedge, cost 1
      return {
        name: 'removing edge 1–2 from the 5-cycle makes the minimum tour cost 1 (NO)',
        readouts: ['#verdict', '#tour-detail'],
        input: [{ check: '#edge-controls input', value: false }],
        expect: {
          '#verdict': `Minimum TSP tour cost = ${best}. With decision bound k = 0, answer is ` + (best === 0 ? 'YES: G has a Hamiltonian cycle.' : 'NO: every tour needs at least one nonedge.'),
          '#tour-detail': t => {
            const m = t.match(/^Best tour: ([\d →]+)\. Number of original edges: (\d+)\/10\./); if (!m) return false;
            const tour = m[1].split('→').map(x => Number(x.trim()) - 1);
            return tour.length === 6 && tour[0] === tour[5] && new Set(tour.slice(0, 5)).size === 5 &&
              tourCostBy(tour.slice(0, 5), hamCost) === best && Number(m[2]) === HAM_EDGES.length;
          },
        },
        reset: [{ click: '#reset' }],
      };
    })(),
    {
      // Star K_{1,4}: a tour uses the centre's two tour edges at most, so 3 of its 5 edges are nonedges.
      name: 'star preset needs 3 nonedges',
      readouts: ['#verdict', '#tour-detail'],
      input: [{ select: '#preset', value: 'star' }],
      expect: { '#verdict': `Minimum TSP tour cost = ${minTour(range(5), (u, v) => (u === 0 || v === 0) ? 0 : 1)}. With decision bound k = 0, answer is NO: every tour needs at least one nonedge.` },
      // Reset button reloads the current preset; switch back to the load-time preset instead.
      reset: [{ select: '#preset', value: 'cycle' }, { click: '#reset' }],
    },
  ],

  'visualizations/hamiltonian-figures.html': [
    (() => {
      const best = minTour(UNEVEN_TSP.labels, unevenCost); // a-b-d-c-a = 1+2+1+2 = 6
      return {
        name: `uneven practice TSP: optimum ${best} over 3! = 6 tours`,
        readouts: ['#tsp-out'],
        input: [{ select: '#tsp-example', value: 'uneven' }],
        expect: {
          '#tsp-out': t => {
            const m = t.match(/^Selected tour: ([a-d →]+) Tour cost: (\d+) Minimum: (\d+) Optimal: (YES|NO) Enumerated tours starting at a: (\d+)\.$/); if (!m) return false;
            const tour = m[1].split('→').map(x => x.trim());
            return tour.length === 5 && tour[0] === tour[4] && tourCostBy(tour.slice(0, 4), unevenCost) === best &&
              Number(m[2]) === best && Number(m[3]) === best && m[4] === 'YES' && Number(m[5]) === permutations(UNEVEN_TSP.labels.slice(1)).length;
          },
        },
        reset: [{ click: '#tsp-reset' }],
      };
    })(),
    {
      // Default cover graph: 5 vertices, 4 edges, k = 2. Adding p to {q, r} keeps a cover but has size 3 ≠ k,
      // so no witness; the gadget graph has 12·|E| + k = 12·4 + 2 = 50 vertices.
      name: 'selecting three cover vertices with k = 2 produces no witness',
      readouts: ['#cover-out'],
      input: [{ check: '#cover-choices input', value: true }],
      expect: {
        '#cover-out': t => {
          const m = t.match(/^k=2 \| Selected: (.*?) Cover valid: true Selector\/gadget graph: 50 vertices\. Hamiltonian witness: Not produced: select exactly k covering vertices$/);
          return !!m && sameSet(listOf(m[1]), ['p', 'q', 'r']);
        },
      },
      reset: [{ click: '#cover-reset' }],
    },
  ],

  'visualizations/hashing.html': [
    {
      name: 'quadratic probing of 12, 22, 32, 42 into m = 10',
      // Also changes the universal-hash key: Reset must restore that result too. Defaults a = 4, b = 7, p = 13, m = 5.
      readouts: ['#probe-output', '#chain-output', '#hash-output'],
      input: [{ fill: '#keys', value: '12,22,32,42' }, { select: '#method', value: 'quadratic' }, { click: '#probe' }, { fill: '#k', value: '11' }, { click: '#hash' }],
      expect: { '#probe-output': norm(probeOracle([12, 22, 32, 42], 10, true)), '#hash-output': `Result = ${((4 * 11 + 7) % 13) % 5}` }, // h_ab(k) = ((ak + b) mod p) mod m
      reset: [{ click: '#reset' }],
    },
    {
      name: 'chaining 5, 15, 25, 7 into m = 5 puts 25 → 15 → 5 in slot 0',
      readouts: ['#probe-output', '#chain-output'],
      input: [{ fill: '#keys', value: '5,15,25,7' }, { fill: '#m', value: '5' }, { click: '#chain' }],
      expect: { '#chain-output': chainOracle([5, 15, 25, 7], 5) },
      reset: [{ click: '#reset' }],
    },
  ],

  'visualizations/heapsort.html': [
    (() => {
      const h = heapOracle([4, 10, 3, 5, 1]);
      return {
        name: 'heapsort of 4, 10, 3, 5, 1 ends sorted',
        readouts: ['#status'],
        input: [{ fill: '#data', value: '4,10,3,5,1' }, { click: '#run' }, { click: '#next', times: h.total + 5 }],
        expect: { '#status': `Step ${h.total}/${h.total} — Sorted. Heap size: 0. Array: ${h.sorted.join(', ')}` },
        reset: [{ click: '#reset' }],
      };
    })(),
    (() => {
      const h = heapOracle([4, 10, 3, 5, 1]); // BUILD-MAX-HEAP → 10, 5, 3, 4, 1
      return {
        name: 'BUILD-MAX-HEAP of 4, 10, 3, 5, 1 gives 10, 5, 3, 4, 1',
        readouts: ['#status'],
        input: [{ fill: '#data', value: '4,10,3,5,1' }, { click: '#run' }, { click: '#next', times: h.builtStep - 1 }],
        expect: { '#status': `Step ${h.builtStep}/${h.total} — Max heap built. Heap size: 5. Array: ${h.built.join(', ')}` },
        reset: [{ click: '#reset' }],
      };
    })(),
  ],

  // No reset/source/preset control on this page: outputs are computed once from the input fields at load.
  'visualizations/linear-sorting.html': [
    {
      name: 'stable counting sort of 3, 1, 3, 0, 1',
      readouts: ['#count-out'],
      input: [{ fill: '#count', value: '3,1,3,0,1' }, { click: '#count-run' }],
      expect: { '#count-out': countingOracle([3, 1, 3, 0, 1]) },
      reset: [{ click: '#count-reset' }],
    },
    {
      name: 'base-2 radix sort of 5, 3, 6',
      readouts: ['#radix-out'],
      input: [{ fill: '#radix', value: '5,3,6' }, { select: '#base', value: '2' }, { click: '#radix-run' }],
      expect: { '#radix-out': radixOracle([5, 3, 6], 2) },
      reset: [{ click: '#radix-reset' }],
    },
  ],
};
