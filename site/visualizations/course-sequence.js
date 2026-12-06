/**
 * ENEE 641 material progression: the single source of order for the course index
 * (parts and chapter groups) and for the "Builds on / Next" links on lesson pages.
 * Regenerate with: node scripts/build-sequence.mjs
 */
export const PARTS=[
 {id:'part-foundations',title:'Part I: Foundations',chapters:[1,2,3,4]},
 {id:'part-sorting',title:'Part II: Sorting and selection',chapters:[6,7,8,9]},
 {id:'part-data-structures',title:'Part III: Data structures',chapters:[11,12,13,18,14]},
 {id:'part-design',title:'Part IV: Design and analysis techniques',chapters:[15,16,17]},
 {id:'part-graphs',title:'Part V: Graph algorithms',chapters:[22,23,24,25]},
 {id:'part-hardness',title:'Part VI: Hardness and approximation',chapters:[34,35]},
 {id:'part-parallel',title:'Part VII: Parallel algorithms and accelerators',cards:['parallel-algorithms.html','tiled-matmul.html','gpu-tpu-figures.html','systolic-array.html']},
];
export const REVIEWS={id:'part-reviews',title:'Reviews'};

/** Old lesson URLs kept as redirect stubs (old file → new file). They are not lessons and are not in the sequence. */
export const REDIRECTS={'gpu-slide-figures.html':'gpu-tpu-figures.html'};

/** Lesson pages in site/visualizations/, in progression order. */
export const SEQUENCE=[
 ['foundations.html','Foundations and recurrences'],
 ['heapsort.html','Heaps and heapsort'],
 ['linear-sorting.html','Linear-time sorting'],
 ['hashing.html','Hash tables'],
 ['bst.html','Binary search trees'],
 ['red-black-tree.html','Red-black tree insertion'],
 ['two-three-tree.html','2–3 tree insertion'],
 ['balanced-deletion.html','Balanced-tree deletion'],
 ['augmented-trees.html','Augmented trees'],
 ['dynamic-programming.html','Dynamic programming'],
 ['greedy.html','Greedy algorithms'],
 ['amortized.html','Amortized analysis'],
 ['graph-traversal.html','BFS and topological order'],
 ['graph-structure.html','DFS, connectivity and Euler tours'],
 ['mst.html','Minimum spanning trees'],
 ['shortest-paths.html','Single-source shortest paths'],
 ['reliable-paths.html','Shortest-path transformations'],
 ['floyd-warshall.html','All-pairs shortest paths'],
 ['reductions-map.html','NP-completeness reduction map'],
 ['clique-cover.html','3-CNF-SAT to CLIQUE to VERTEX-COVER'],
 ['figure34-15.html','CLIQUE to VERTEX-COVER'],
 ['ham-tsp.html','HAM-CYCLE to TSP'],
 ['subset-sum.html','3-CNF-SAT to SUBSET-SUM'],
 ['hamiltonian-figures.html','Vertex cover, Hamiltonian cycle and TSP'],
 ['vertex-cover.html','Approximate vertex cover'],
 ['approximation-lab.html','Approximation algorithms lab'],
 ['parallel-algorithms.html','Parallel algorithms'],
 ['tiled-matmul.html','Matrix tiling'],
 ['gpu-tpu-figures.html','GPU and TPU figures'],
 ['systolic-array.html','Systolic arrays'],
].map(([page,title])=>({page,title}));
