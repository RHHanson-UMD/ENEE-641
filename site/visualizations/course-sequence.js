/**
 * Lesson order, foundations first: the single source of order for the course index
 * (parts and chapter groups) and for the "Builds on / Next" links on lesson pages.
 * Regenerate with: node scripts/build-sequence.mjs
 */
export const PARTS=[
 {id:'part-foundations',title:'Part I: Foundations and analysis tools',chapters:[1,2,3,7,4,9]},
 {id:'part-sorting',title:'Part II: Sorting',chapters:[6,8]},
 {id:'part-data-structures',title:'Part III: Hashing and search trees',chapters:[11,12,13,18,14]},
 {id:'part-design',title:'Part IV: Design techniques',chapters:[15,16]},
 {id:'part-graphs',title:'Part V: Graph algorithms and amortized analysis',chapters:[23,17,22,24,25]},
 {id:'part-hardness',title:'Part VI: Hardness and approximation',chapters:[34,35]},
 {id:'part-parallel',title:'Part VII: Accelerators and parallel algorithms',cards:['tiled-matmul.html','gpu-tpu-figures.html','systolic-array.html','parallel-algorithms.html']},
];
export const REVIEWS={id:'part-reviews',title:'Reviews'};

/** Old lesson URLs kept as redirect stubs (old file → new file). They are not lessons and are not in the sequence. */
export const REDIRECTS={'gpu-slide-figures.html':'gpu-tpu-figures.html'};

/** Lesson pages in site/visualizations/, in lesson order, foundations first. */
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
 ['mst.html','Minimum spanning trees'],
 ['amortized.html','Amortized analysis'],
 ['graph-traversal.html','BFS and topological order'],
 ['graph-structure.html','DFS, connectivity and Euler tours'],
 ['shortest-paths.html','Single-source shortest paths'],
 ['reliable-paths.html','Shortest-path transformations'],
 ['floyd-warshall.html','All-pairs shortest paths'],
 ['reductions-map.html','NP-completeness reduction map'],
 ['clique-cover.html','3-CNF-SAT to CLIQUE to VERTEX-COVER'],
 ['figure34-15.html','CLIQUE to VERTEX-COVER'],
 ['hamiltonian-figures.html','Vertex cover, Hamiltonian cycle and TSP'],
 ['ham-tsp.html','HAM-CYCLE to TSP'],
 ['subset-sum.html','3-CNF-SAT to SUBSET-SUM'],
 ['vertex-cover.html','Approximate vertex cover'],
 ['approximation-lab.html','Approximation algorithms lab'],
 ['tiled-matmul.html','Matrix tiling'],
 ['gpu-tpu-figures.html','GPU and TPU figures'],
 ['systolic-array.html','Systolic arrays'],
 ['parallel-algorithms.html','Parallel algorithms'],
].map(([page,title])=>({page,title}));
