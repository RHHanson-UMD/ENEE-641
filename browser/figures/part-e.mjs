// Per-figure checks, part E: parallel prefix sums, pointer jumping and list ranking. Inputs are typed here by hand;
// every expected readout is recomputed by the small serial oracles below, not by site code.

const norm = s => String(s).replace(/\s+/g, ' ').trim();
const lg = n => Math.log2(n);
/** Serial inclusive prefix sums. */
const prefix = a => a.reduce((out, x, i) => (out.push(i ? out[i - 1] + x : x), out), []);
/** Number of nodes after each position (1-indexed positions, list given head first). */
const after = order => { const d = Array(order.length); order.forEach((p, j) => { d[p - 1] = order.length - 1 - j; }); return d; };

// Balanced tree on 2, -1, 3, 0 (n = 4): last round is downsweep level 0, which reads C(1,1) twice.
const T4 = [2, -1, 3, 0], T4n = T4.length, T4T = 2 * lg(T4n) + 2, T4W = 4 * T4n - 2;
// Default values with the EREW split: 3 log n + 2 rounds, no concurrent reads.
const T8 = [5, 3, -2, 6, 4, 1, 7, 2], T8T = 3 * lg(T8.length) + 2;

// Work chart at n = 64.
const WK = 6, WN = 2 ** WK, W_TREE = 4 * WN - 2, W_DBL = WK * WN + 1;

// Packing.
const PV = [7, 1, 4, 9], PF = [1, 1, 0, 1], PP = prefix(PF);

// Pointer jumping on 2 → 5 → 3 → 1 → 4 after one round.
const LO = [2, 5, 3, 1, 4], LD = after(LO), LN = LO.length, LJ = Math.ceil(lg(LN));
const LR1 = LD.map(d => Math.min(2, d)), LS1 = LD.map((d, i) => LO[LO.indexOf(i + 1) + Math.min(2, d)]);

// Doubling scan schedule for n = 32 on p = 4.
const SK = 5, SN = 2 ** SK, SP = 4, SX = [SN]; for (let d = 1; d < SN; d *= 2) SX.push(SN - d);
const SW = SX.reduce((a, b) => a + b, 0), ST = SX.length, SS = SX.reduce((a, x) => a + Math.ceil(x / SP), 0);

export const FIGURES_E = {
  'visualizations/parallel-prefix.html': [
    {
      name: `Tree prefix sums of ${T4.join(',')} end with ${prefix(T4).join(', ')}, W = 4n − 2 = ${T4W}, T = ${T4T}`,
      readouts: ['#tree-status', '#tree-stats'],
      input: [{ fill: '#tree-values', value: T4.join(',') }, { click: '#tree-build' }, { click: '#tree-last' }],
      expect: {
        '#tree-status': norm(`Round ${T4T} of ${T4T}: Downsweep level 0: C(0,i) from C(1,·) and B(0,i). Active processors: ${T4n}. Prefixes C(0,1..n): ${prefix(T4).join(', ')}.`),
        '#tree-stats': norm(`W so far = ${T4W} of 4n − 2 = ${T4W}. T so far = ${T4T} of 2 log n + 2 = ${T4T}. Cells read twice in this round: C(1,1).`),
      },
      reset: [{ click: '#tree-reset' }],
    },
    {
      name: `EREW split on the default values takes 3 log n + 2 = ${T8T} rounds with no concurrent reads`,
      readouts: ['#tree-status', '#tree-stats'],
      input: [{ check: '#tree-erew' }, { click: '#tree-last' }],
      expect: {
        '#tree-status': t => t.startsWith(`Round ${T8T} of ${T8T}: Downsweep level 0 (odd i):`) && t.endsWith(`Prefixes C(0,1..n): ${prefix(T8).join(', ')}.`),
        '#tree-stats': t => t.endsWith(`T so far = ${T8T} of 3 log n + 2 = ${T8T}. Cells read twice in this round: none.`),
      },
      reset: [{ click: '#tree-reset' }],
    },
    {
      name: `Work chart at n = ${WN}: tree ${W_TREE}, doubling ${W_DBL}`,
      readouts: ['#work-out'],
      input: [{ range: '#work-k', value: WK }],
      expect: {
        '#work-out': norm(`n = ${WN}: balanced tree W = ${W_TREE}, T = ${2 * WK + 2}; doubling scan W = ${W_DBL}, T = ${WK + 1}; serial ${WN - 1} operations. Doubling/tree work ratio = ${(W_DBL / W_TREE).toFixed(2)}.`),
      },
      reset: [{ click: '#work-reset' }],
    },
    {
      name: `Packing ${PV.join(',')} with flags ${PF.join(',')} keeps the flagged values in order`,
      readouts: ['#pack-out'],
      input: [{ fill: '#pack-values', value: PV.join(',') }, { fill: '#pack-flags', value: PF.join(',') }, { click: '#pack-run' }],
      expect: {
        '#pack-out': norm(`Prefix counts P(i): ${PP.join(', ')}. Target cell of each element: ${PF.map((f, i) => f ? PP[i] : '—').join(', ')}. ` +
          `Packed output: ${PV.filter((_, i) => PF[i]).join(', ')}. W = ${4 * PV.length - 2 + PV.length}, T = ${2 * lg(PV.length) + 3}.`),
      },
      reset: [{ click: '#pack-reset' }],
    },
    {
      name: `Pointer jumping on ${LO.join(' → ')}: ranks capped at 2 after one round`,
      readouts: ['#list-status', '#list-stats'],
      input: [{ fill: '#list-order', value: LO.join(',') }, { click: '#list-build' }, { click: '#list-next' }],
      expect: {
        '#list-stats': norm(`R(1..${LN}) = ${LR1.join(', ')}. S(1..${LN}) = ${LS1.join(', ')}. W so far = ${2 * LN} of n(⌈log n⌉ + 1) = ${LN * (LJ + 1)}. T so far = 2 of ⌈log n⌉ + 1 = ${LJ + 1}.`),
        '#list-status': t => t.startsWith(`Round 1 of ⌈log n⌉ = ${LJ}:`),
      },
      reset: [{ click: '#list-reset' }],
    },
    {
      name: `Doubling scan, n = ${SN}, p = ${SP}: ${SS} steps`,
      readouts: ['#sched-out'],
      input: [{ select: '#sched-alg', value: 'doubling' }, { fill: '#sched-k', value: SK }, { fill: '#sched-p', value: SP }, { click: '#sched-run' }],
      expect: {
        '#sched-out': norm(`Doubling scan, n = ${SN}: W = ${SW}, T = ${ST} rounds. With p = ${SP}: Σ⌈xᵢ/p⌉ = ${SS} steps ≤ W/p + T = ${(SW / SP + ST).toFixed(2)}; ` +
          `lower bound max(W/p, T) = ${Math.max(SW / SP, ST).toFixed(2)}. Serial: ${SN - 1} operations. Speed-up ${SN - 1}/${SS} = ${((SN - 1) / SS).toFixed(2)}, efficiency ${((SN - 1) / SS / SP).toFixed(2)}.`),
      },
      reset: [{ click: '#sched-reset' }],
    },
  ],
};
