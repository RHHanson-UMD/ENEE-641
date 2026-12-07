// Per-figure checks for site/visualizations/logic.html. Expected values come from the small oracles below, written
// without the page's engine: truth tables by direct JavaScript evaluation, the quantifier grid by brute force, and
// the CNF and negation results derived by hand from the rewriting rules.

const tv = b => (b ? 'T' : 'F');
/** Rows of an assignment to p, q, r in the page's order: T before F, p varying slowest. */
const ROWS = Array.from({ length: 8 }, (_, k) => ({ p: !(k & 4), q: !(k & 2), r: !(k & 1) }));

// (p ∨ r) ∧ ¬(q ∧ r): contingent; its CNF by rewriting is (p ∨ r) ∧ (¬q ∨ ¬r), found by hand with De Morgan.
const fx = ({ p, q, r }) => (p || r) && !(q && r);
const fxTrue = ROWS.filter(fx);
const minterm = e => ['p', 'q', 'r'].map(v => (e[v] ? '' : '¬') + v).join(' ∧ ');
const FX_DNF = fxTrue.map(e => `(${minterm(e)})`).join(' ∨ ');

/** ∀x∃y and ∃y∀x on D = {0, …, n − 1}, in the page's wording. */
function quantText(P, n) {
  const D = [...Array(n).keys()];
  const wit = D.map(x => D.find(y => P(x, y)) ?? null);
  const fe = wit.every(y => y !== null);
  const col = D.map(y => D.find(x => !P(x, y)) ?? null);
  const w = col.indexOf(null);
  const cells = D.flatMap(x => D.map(y => P(x, y)));
  const count = cells.filter(Boolean).length;
  return {
    fe: `∀x ∃y P(x, y): ${fe}. ` + (fe ? `Witnesses y for x = ${D.join(', ')}: ${wit.join(', ')}.` : `Counterexample: no y works for x = ${wit.indexOf(null)}.`),
    ef: `∃y ∀x P(x, y): ${w >= 0}. ` + (w >= 0 ? `Witness: y = ${w} works for every x.` : 'No single y works: ' + col.map((x, y) => `y = ${y} fails at x = ${x}`).join('; ') + '.'),
    counts: `P holds in ${count} of ${n * n} cells. ∀x ∀y P: ${count === n * n}; ∃x ∃y P: ${count > 0}.`,
  };
}
const SQUARE6 = quantText((x, y) => (y * y) % 6 === x, 6);
const BITS4 = quantText((x, y) => (x & y) === 0, 4);

export const FIGURES_LOGIC = {
  'visualizations/logic.html': [
    {
      name: `evaluator: (p ∨ r) ∧ ¬(q ∧ r) is contingent with ${fxTrue.length} true rows`,
      readouts: ['#fx-class', '#fx-rows', '#fx-sat', '#fx-valid', '#fx-dnf', '#fx-cnf'],
      input: [{ fill: '#fx-input', value: '(p | r) & ~(q & r)' }],
      expect: {
        '#fx-class': 'Contingent: satisfiable but not valid',
        '#fx-rows': `${fxTrue.length} of 8`,
        '#fx-sat': 'yes',
        '#fx-valid': 'no',
        '#fx-dnf': FX_DNF,
        '#fx-cnf': '(p ∨ r) ∧ (¬q ∨ ¬r) (2 clauses)',
      },
      reset: [{ click: '#fx-reset' }],
    },
    {
      name: 'quantifier grid: (y · y) mod 6 = x fails both orders; the counterexample is x = 2',
      readouts: ['#qx-fe', '#qx-ef', '#qx-counts'],
      input: [{ select: '#qx-preset', value: 'square' }, { select: '#qx-n', value: '6' }],
      expect: { '#qx-fe': SQUARE6.fe, '#qx-ef': SQUARE6.ef, '#qx-counts': SQUARE6.counts },
      reset: [{ click: '#qx-reset' }],
    },
    {
      name: 'quantifier grid: x AND y = 0 on 4 values has the witness column y = 0',
      readouts: ['#qx-fe', '#qx-ef', '#qx-counts', '#qx-legend'],
      input: [{ select: '#qx-preset', value: 'bits' }, { select: '#qx-n', value: '4' }, { select: '#qx-mode', value: 'ef' }],
      expect: { '#qx-fe': BITS4.fe, '#qx-ef': BITS4.ef, '#qx-counts': BITS4.counts, '#qx-legend': 'Solid outline: a column y that is true for every x.' },
      reset: [{ click: '#qx-reset' }],
    },
    {
      name: 'negation stepper: no collisions, negated in four steps',
      readouts: ['#ng-count', '#ng-current'],
      input: [{ select: '#ng-preset', value: 'collision' }, { click: '#ng-all' }],
      expect: { '#ng-count': 'Step 4 of 4', '#ng-current': '∃a ∃b (h(a) = h(b) ∧ a ≠ b)' },
      reset: [{ click: '#ng-reset' }],
    },
  ],
};
export const ORACLES = { fxTrue: fxTrue.map(e => tv(e.p) + tv(e.q) + tv(e.r)), SQUARE6, BITS4 }; // for cross-checking only
