// Per-course settings for the browser smoke tests.
// known: pages that break a rule today, by rule. A new failure fails the run, and a listed
// failure that no longer occurs also fails, so these lists have to be kept exact.
//   align: which left edges (studyTools, onThisPage, main) are off the brand's edge at 1280 px.
//   axe: serious or critical axe rule ids.
//   overflow: viewport widths ('375', '1280') with horizontal overflow.
// Every entry is a known defect listed as a follow-up in the pull request that added it.
export const SITE={
 base:'/ENEE-641/',
 known:{
  align:{
  'mastery.html':['main'],
  'reference.html':['main'],
  'resources.html':['main'],
  'review.html':['main'],
  'reviews/exam-1.html':['main'],
  'reviews/exam-2-practice.html':['main'],
  'reviews/exam-2.html':['main'],
  'search.html':['main'],
  'study-guide.html':['main'],
  'visualizations/amortized.html':['main'],
  'visualizations/approximation-lab.html':['main'],
  'visualizations/augmented-trees.html':['main'],
  'visualizations/balanced-deletion.html':['main'],
  'visualizations/bst.html':['main'],
  'visualizations/clique-cover.html':['main'],
  'visualizations/dynamic-programming.html':['main'],
  'visualizations/figure34-15.html':['main'],
  'visualizations/floyd-warshall.html':['main'],
  'visualizations/foundations.html':['main'],
  'visualizations/gpu-tpu-figures.html':['main'],
  'visualizations/graph-structure.html':['main'],
  'visualizations/graph-traversal.html':['main'],
  'visualizations/greedy.html':['main'],
  'visualizations/ham-tsp.html':['main'],
  'visualizations/hamiltonian-figures.html':['main'],
  'visualizations/hashing.html':['main'],
  'visualizations/heapsort.html':['main'],
  'visualizations/linear-sorting.html':['main'],
  'visualizations/mst.html':['main'],
  'visualizations/parallel-algorithms.html':['main'],
  'visualizations/red-black-tree.html':['main'],
  'visualizations/reductions-map.html':['main'],
  'visualizations/reliable-paths.html':['main'],
  'visualizations/shortest-paths.html':['main'],
  'visualizations/systolic-array.html':['main'],
  'visualizations/tiled-matmul.html':['main'],
  'visualizations/two-three-tree.html':['main'],
  'visualizations/vertex-cover.html':['main'],
  },
  axe:{},
  overflow:{},
 },
};
