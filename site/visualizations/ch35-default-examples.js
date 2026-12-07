/**
 * Default examples for the Chapter 35 lessons (vertex cover, metric TSP, set cover, SUBSET-SUM and TRIM).
 * Each is an original instance in the style of the figure or example in CLRS Chapter 35, from CLRS, Introduction to Algorithms, 3rd ed.: similar in size
 * and shape, so the same idea shows, but with this project's own data and layout. Expected values are
 * recomputed from these data by the tests.
 */
export const SOURCE_BOOK = 'Cormen, Leiserson, Rivest & Stein, Introduction to Algorithms, 3rd ed.';
export const SOURCE_DECK = 'CLRS Chapter 35';
const style = ref => 'Original example in the style of CLRS 3e, ' + ref;

export const vertexCoverDefault = {
  id: 'original-vertex-cover',
  styleOf: 'Fig. 35.1',
  provenance: style('Fig. 35.1'),
  n: 7,
  labels: ['a', 'b', 'c', 'd', 'e', 'f', 'g'],
  // Taken in this order, the first three edges form the maximal matching.
  edges: [[0,1], [2,3], [4,5], [1,2], [1,6], [3,4], [5,6], [3,6]],
  positions: [[70,115],[175,60],[285,135],[385,70],[470,190],[390,310],[215,290]],
  expectedMatching: [[0,1],[2,3],[4,5]],
  expectedCoverSize: 6,
  expectedOptimumSize: 3
};

export const tspDefault = {
  id: 'original-metric-tsp',
  styleOf: 'Fig. 35.2',
  provenance: style('Fig. 35.2'),
  labels: ['a','b','c','d','e','f','g','h'],
  // Eight cities on an integer grid, x in 0..5 and y in 0..4.
  points: [[0,1],[2,0],[1,3],[3,2],[5,1],[4,4],[2,4],[5,3]]
};

export const setCoverDefault = {
  id: 'original-set-cover',
  styleOf: 'Fig. 35.3',
  provenance: style('Fig. 35.3'),
  // Twelve elements numbered row-major on a 3 × 4 grid.
  universe: [1,2,3,4,5,6,7,8,9,10,11,12],
  sets: [
    [1,2,5,6,9,10], // S1: left half
    [1,2,3,4],      // S2: top row
    [5,6,7,8],      // S3: middle row
    [9,10,11,12],   // S4: bottom row
    [3,7],          // S5
    [4,8,12]        // S6: right column
  ],
  preferredOrder: [0,1,2,3,4,5]
};

export const subsetSumDefault = {
  id: 'original-subset-sum',
  styleOf: 'the Section 35.5 approximation-scheme example',
  provenance: style('Section 35.5 (approximation-scheme example)'),
  // Five items with a wide spread. With ε = 0.25, δ = ε/2n = 0.025: TRIM drops 173 after 109 and
  // 184, 222, 233, 289 after 120, so the scheme returns 282 while the optimum is 293 = t.
  values: [38,60,75,109,120],
  target: 293,
  epsilon: 0.25
};

export const trimDefault = {
  id: 'original-trim',
  styleOf: 'the Section 35.5 TRIM example',
  provenance: style('Section 35.5 (TRIM example)'),
  values: [20,21,23,25,30,32,33,40,41,46],
  delta: 0.1
};
