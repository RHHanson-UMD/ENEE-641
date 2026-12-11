// Per-figure checks for site/visualizations/sets-relations-functions.html. Expected readouts come from the small
// oracle below, written without the page's engine: each property is checked from its definition over the pair list,
// and the first counterexample is found by scanning rows a to d, then columns, then the third element.

const L = ['a', 'b', 'c', 'd'];
const parse = s => s.split(' ').filter(Boolean);
function readouts(pairs) {
  const S = new Set(pairs);
  const miss = L.find(a => !S.has(a + a));
  let sym = null, tri = null;
  for (const a of L) for (const b of L) if (!sym && S.has(a + b) && !S.has(b + a)) sym = [a, b];
  for (const a of L) for (const b of L) for (const c of L) if (!tri && S.has(a + b) && S.has(b + c) && !S.has(a + c)) tri = [a, b, c];
  const fails = [miss && 'reflexive', sym && 'symmetric', tri && 'transitive'].filter(Boolean);
  let eq;
  if (fails.length) eq = 'no: not ' + fails.join(', not ');
  else {
    const left = [...L], cl = [];
    while (left.length) { const c = L.filter(x => S.has(left[0] + x)); cl.push(c); for (const x of c) left.splice(left.indexOf(x), 1); }
    eq = `yes, ${cl.length} class${cl.length > 1 ? 'es' : ''}: ` + cl.map(c => `{${c.join(', ')}}`).join(', ');
  }
  return {
    '#rx-count': `${S.size} of 16 pairs`,
    '#rx-ref': miss ? `no: (${miss}, ${miss}) is missing` : 'yes',
    '#rx-sym': sym ? `no: (${sym[0]}, ${sym[1]}) is in R but (${sym[1]}, ${sym[0]}) is not` : 'yes',
    '#rx-tra': tri ? `no: (${tri[0]}, ${tri[1]}) and (${tri[1]}, ${tri[2]}) are in R but (${tri[0]}, ${tri[2]}) is not` : 'yes',
    '#rx-eq': eq,
  };
}
const DEFAULT = parse('aa bb cc dd ab ba bc cb');
const READ = ['#rx-count', '#rx-ref', '#rx-sym', '#rx-tra', '#rx-eq'];

export const FIGURES_RELATIONS = {
  'visualizations/sets-relations-functions.html': [
    {
      name: 'explorer: adding (a, c) and (c, a) to the original example gives an equivalence relation with two classes',
      readouts: READ,
      input: [{ click: '[data-pair="ac"]' }, { click: '[data-pair="ca"]' }],
      expect: readouts([...DEFAULT, 'ac', 'ca']),
      reset: [{ click: '#rx-reset' }],
    },
    {
      name: 'explorer: removing (b, b) from the original example breaks reflexivity, and (d, a) breaks symmetry',
      readouts: READ,
      input: [{ click: '[data-pair="bb"]' }, { click: '[data-pair="da"]' }],
      expect: readouts([...DEFAULT.filter(p => p !== 'bb'), 'da']),
      reset: [{ click: '#rx-reset' }],
    },
    {
      name: 'explorer: the empty relation is symmetric and transitive but not reflexive',
      readouts: READ,
      input: [{ select: '#rx-preset', value: 'empty' }],
      expect: readouts([]),
      reset: [{ click: '#rx-reset' }],
    },
    {
      name: 'explorer: the chain a ≤ b ≤ c ≤ d is reflexive and transitive but not symmetric',
      readouts: READ,
      input: [{ select: '#rx-preset', value: 'chain' }],
      expect: readouts(parse('aa bb cc dd ab ac ad bc bd cd')),
      reset: [{ click: '#rx-reset' }],
    },
  ],
};
